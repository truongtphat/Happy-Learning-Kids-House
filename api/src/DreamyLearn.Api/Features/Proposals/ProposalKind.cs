using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Media;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Proposals;

/// <summary>The part that is the same for every kind with content of type <typeparamref name="TContent"/>.</summary>
public abstract class ProposalKind<TContent>(DreamyLearnDbContext db) : IProposalKind
    where TContent : class
{
    public abstract string Name { get; }

    public abstract string Area { get; }

    protected DreamyLearnDbContext Db { get; } = db;

    public ProposalReading Read(JsonElement content)
    {
        var problems = new ProposalProblems();
        if (ProposalJson.ReadStrict<TContent>(content, problems) is not { } read)
        {
            return new ProposalReading(string.Empty, null, problems.Found);
        }

        var clean = Clean(read);
        Check(clean, problems);
        return new ProposalReading(TitleOf(clean), ProposalJson.Write(clean), problems.Found);
    }

    public async Task<IReadOnlyList<ContentProblem>> CheckReferencesAsync(string contentJson, Guid makerId, CancellationToken cancellationToken)
    {
        var content = ProposalJson.Read<TContent>(contentJson);
        var names = PicturesOf(content);
        var keys = names.Select(PictureFiles.KeyOf).ToList();
        var pictures = await Db.MediaAssets.AsNoTracking()
            .UsableBy(makerId)
            .Where(asset => asset.Kind == MediaKind.Image && keys.Contains(asset.R2Key))
            .ToListAsync(cancellationToken);

        var problems = new ProposalProblems();
        var json = JsonElement.Parse(contentJson);
        foreach (var missing in names.Except(pictures.Select(asset => PictureFiles.NameOf(asset.R2Key)), StringComparer.Ordinal))
        {
            foreach (var path in ContentPath.Find(json, missing))
            {
                problems.Add(LessonProblems.MissingMedia, path);
            }
        }

        await CheckReferencesAsync(content, pictures, problems, cancellationToken);
        return problems.Found;
    }

    public IReadOnlyList<string> PicturesOf(string contentJson) => PicturesOf(ProposalJson.Read<TContent>(contentJson));

    public Task<string?> FindMarkAsync(string contentJson, CancellationToken cancellationToken) =>
        FindMarkAsync(ProposalJson.Read<TContent>(contentJson), cancellationToken);

    public Task<Acceptance> AcceptAsync(ContentProposal proposal, CancellationToken cancellationToken) =>
        AcceptAsync(ProposalJson.Read<TContent>(proposal.ContentJson), cancellationToken);

    protected abstract string TitleOf(TContent content);

    protected abstract void Check(TContent content, ProposalProblems problems);

    protected abstract Task<Acceptance> AcceptAsync(TContent content, CancellationToken cancellationToken);

    protected virtual TContent Clean(TContent content) => content;

    protected virtual IReadOnlyList<string> PicturesOf(TContent content) => [];

    protected virtual Task<string?> FindMarkAsync(TContent content, CancellationToken cancellationToken) => Task.FromResult<string?>(null);

    protected virtual Task CheckReferencesAsync(
        TContent content,
        IReadOnlyList<MediaAsset> pictures,
        ProposalProblems problems,
        CancellationToken cancellationToken) => Task.CompletedTask;
}
