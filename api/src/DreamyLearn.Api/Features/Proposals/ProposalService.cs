using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Media;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Proposals;

/// <param name="MadeWith">The name of the AI tool, from its connection.</param>
public sealed record ProposalMaker(Guid StaffId, StaffRole Role, string MadeWith);

public sealed record ProposalResult(ContentProposal? Proposal, string? Error = null, IReadOnlyList<ContentProblem>? Problems = null);

public sealed class ProposalService(DreamyLearnDbContext db, IEnumerable<IProposalKind> kinds, TimeProvider clock)
{
    public const int MaxOpen = 30;
    public const int MaxOpenOfAdmin = 10 * MaxOpen;

    public IProposalKind? FindKind(string? name) => kinds.FirstOrDefault(kind => kind.Name == name);

    public IProposalKind KindOf(ContentProposal proposal) =>
        FindKind(proposal.Kind) ?? throw new InvalidOperationException($"No kind of proposal is called {proposal.Kind}.");

    /// <param name="maker">Who makes it, with which tool.</param>
    /// <param name="kindName">The kind.</param>
    /// <param name="content">Its content, not checked yet.</param>
    /// <param name="basedOn">The mark the tool was given with what it read; without one, the state of now counts.</param>
    /// <param name="cancellationToken">Ends the work early.</param>
    public async Task<ProposalResult> CreateAsync(
        ProposalMaker maker,
        string kindName,
        JsonElement content,
        string? basedOn,
        CancellationToken cancellationToken)
    {
        if (FindKind(kindName) is not { } kind)
        {
            return new ProposalResult(null, ProposalErrors.UnknownKind);
        }

        var (reading, problems) = await CheckAsync(kind, content, maker.StaffId, cancellationToken);
        if (problems.Count > 0)
        {
            return new ProposalResult(null, ProposalErrors.InvalidContent, problems);
        }

        // The person's row is locked, so proposals at the same moment are counted one after the other.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.ExecuteSqlAsync($"SELECT 1 FROM staff_user WHERE id = {maker.StaffId} FOR UPDATE", cancellationToken);
        var open = await db.ContentProposals.CountAsync(
            proposal => proposal.StaffId == maker.StaffId && proposal.Status == ProposalStatus.Open,
            cancellationToken);
        if (open >= (maker.Role == StaffRole.Admin ? MaxOpenOfAdmin : MaxOpen))
        {
            return new ProposalResult(null, ProposalErrors.TooManyOpen);
        }

        var now = clock.GetUtcNow();
        var created = new ContentProposal
        {
            Id = Guid.CreateVersion7(now),
            Kind = kind.Name,
            Title = reading.Title,
            ContentJson = reading.ContentJson!,
            BasedOn = await MarkAsync(kind, reading.ContentJson!, basedOn, cancellationToken),
            Status = ProposalStatus.Open,
            StaffId = maker.StaffId,
            MadeWith = maker.MadeWith,
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.ContentProposals.Add(created);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new ProposalResult(created);
    }

    /// <summary>Replaces the content of an own open proposal.</summary>
    public Task<ProposalResult> UpdateAsync(
        ProposalMaker maker,
        Guid id,
        JsonElement content,
        string? basedOn,
        CancellationToken cancellationToken) => ChangeOpenAsync(id, maker.StaffId, async proposal =>
    {
        var kind = KindOf(proposal);
        var (reading, problems) = await CheckAsync(kind, content, maker.StaffId, cancellationToken);
        if (problems.Count > 0)
        {
            return new ProposalResult(null, ProposalErrors.InvalidContent, problems);
        }

        proposal.Title = reading.Title;
        proposal.ContentJson = reading.ContentJson!;
        proposal.BasedOn = await MarkAsync(kind, reading.ContentJson!, basedOn, cancellationToken);
        proposal.MadeWith = maker.MadeWith;
        return null;
    }, cancellationToken);

    /// <summary>The maker takes an own open proposal back.</summary>
    public Task<ProposalResult> WithdrawAsync(ProposalMaker maker, Guid id, CancellationToken cancellationToken) =>
        ChangeOpenAsync(id, maker.StaffId, proposal =>
        {
            proposal.Status = ProposalStatus.Withdrawn;
            return Task.FromResult<ProposalResult?>(null);
        }, cancellationToken);

    public Task<ProposalResult> DeclineAsync(Guid id, string note, CancellationToken cancellationToken) =>
        ChangeOpenAsync(id, makerId: null, proposal =>
        {
            Decide(proposal, ProposalStatus.Declined, note);
            return Task.FromResult<ProposalResult?>(null);
        }, cancellationToken);

    /// <param name="id">The proposal.</param>
    /// <param name="shownHash">Names the content the admin looked at.</param>
    /// <param name="evenIfNewer">The admin knows that something newer exists.</param>
    /// <param name="note">Something for the maker, or null.</param>
    /// <param name="cancellationToken">Ends the work early.</param>
    public Task<ProposalResult> AcceptAsync(
        Guid id,
        string shownHash,
        bool evenIfNewer,
        string? note,
        CancellationToken cancellationToken) => ChangeOpenAsync(id, makerId: null, async proposal =>
    {
        if (LessonJson.Hash(proposal.ContentJson) != shownHash)
        {
            return new ProposalResult(null, ProposalErrors.ChangedSince);
        }

        var kind = KindOf(proposal);
        var problems = await FindProblemsAsync(proposal, cancellationToken);
        if (problems.Count > 0)
        {
            return new ProposalResult(null, ProposalErrors.NotReady, problems);
        }

        if (!evenIfNewer && await HasNewerStateAsync(proposal, cancellationToken))
        {
            return new ProposalResult(null, ProposalErrors.NewerState);
        }

        await WaitingUploads.MoveToLibraryAsync(
            db,
            kind.PicturesOf(proposal.ContentJson).Select(PictureFiles.KeyOf).ToList(),
            cancellationToken);
        var acceptance = await kind.AcceptAsync(proposal, cancellationToken);
        if (acceptance.Error is not null)
        {
            return new ProposalResult(null, acceptance.Error);
        }

        Decide(proposal, ProposalStatus.Accepted, note);
        proposal.MadeId = acceptance.MadeId;
        return null;
    }, cancellationToken);

    /// <summary>Checked again before accepting: the rules or the library may have changed since.</summary>
    public async Task<IReadOnlyList<ContentProblem>> FindProblemsAsync(ContentProposal proposal, CancellationToken cancellationToken) =>
        (await CheckAsync(KindOf(proposal), JsonElement.Parse(proposal.ContentJson), proposal.StaffId, cancellationToken)).Problems;

    public async Task<bool> HasNewerStateAsync(ContentProposal proposal, CancellationToken cancellationToken) =>
        proposal.BasedOn is { } seen && await KindOf(proposal).FindMarkAsync(proposal.ContentJson, cancellationToken) != seen;

    private static async Task<(ProposalReading Reading, IReadOnlyList<ContentProblem> Problems)> CheckAsync(
        IProposalKind kind,
        JsonElement content,
        Guid makerId,
        CancellationToken cancellationToken)
    {
        var reading = kind.Read(content);
        return reading.ContentJson is null || reading.Problems.Count > 0
            ? (reading, reading.Problems)
            : (reading, await kind.CheckReferencesAsync(reading.ContentJson, makerId, cancellationToken));
    }

    // A mark of the wrong form is kept as one that never fits, so the admin is asked.
    private static async Task<string?> MarkAsync(IProposalKind kind, string contentJson, string? basedOn, CancellationToken cancellationToken)
    {
        var now = await kind.FindMarkAsync(contentJson, cancellationToken);
        return now is null || string.IsNullOrEmpty(basedOn) ? now
            : basedOn.Length <= ContentProposal.MaxMarkLength && PlainMark(basedOn) ? basedOn : "?";
    }

    private static bool PlainMark(string mark) => mark.All(character => character is > ' ' and <= '~');

    private void Decide(ContentProposal proposal, ProposalStatus status, string? note)
    {
        proposal.Status = status;
        proposal.Note = note;
        proposal.DecidedAt = clock.GetUtcNow();
    }

    // The row is locked first, so two decisions, or a decision and a change, never happen together.
    private async Task<ProposalResult> ChangeOpenAsync(
        Guid id,
        Guid? makerId,
        Func<ContentProposal, Task<ProposalResult?>> change,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var proposal = (await db.ContentProposals
            .FromSql($"SELECT * FROM content_proposal WHERE id = {id} FOR UPDATE")
            .ToListAsync(cancellationToken)).SingleOrDefault();
        if (proposal is null || (makerId is not null && proposal.StaffId != makerId))
        {
            return new ProposalResult(null, ProposalErrors.NotFound);
        }

        if (proposal.Status != ProposalStatus.Open)
        {
            return new ProposalResult(null, ProposalErrors.NotOpen);
        }

        if (await change(proposal) is { } refused)
        {
            return refused;
        }

        proposal.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new ProposalResult(proposal);
    }
}
