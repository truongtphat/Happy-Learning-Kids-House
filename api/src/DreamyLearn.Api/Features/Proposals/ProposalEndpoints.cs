using System.Security.Claims;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Proposals;

/// <summary>The inbox. Proposals are made only by AI tools, through <see cref="ProposalService"/>.</summary>
public static class ProposalEndpoints
{
    private const int MaxListed = 200;

    public static IEndpointRouteBuilder MapProposalEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/proposals")
            .WithTags("Staff Proposals")
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        group.MapGet("", List).WithName("ListProposals")
            .RequireAuthorization(StaffPolicies.OwnWork)
            .Produces<IReadOnlyList<ProposalListItem>>();

        var one = group.MapGroup("/{id:guid}").ProducesProblem(StatusCodes.Status404NotFound);
        one.MapGet("", Get).WithName("GetProposal")
            .RequireAuthorization(StaffPolicies.OwnWork)
            .Produces<ProposalResponse>();

        var decide = one.MapGroup("")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .AddEndpointFilter(RefuseLostRaceAsync)
            .ProducesProblem(StatusCodes.Status409Conflict);
        decide.MapPost("/accept", Accept).WithName("AcceptProposal").Produces<ProposalResponse>();
        decide.MapPost("/decline", Decline).WithName("DeclineProposal").Produces<ProposalResponse>();

        return endpoints;
    }

    // Someone saved the same crayons or took the same name at this moment: nothing was accepted, and trying again works.
    private static async ValueTask<object?> RefuseLostRaceAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        try
        {
            return await next(context);
        }
        catch (DbUpdateException exception) when (exception is DbUpdateConcurrencyException || UniqueViolation.IsUniqueViolation(exception))
        {
            return Conflict(ProposalErrors.NewerState);
        }
    }

    // Open ones oldest first, because they wait; decided ones newest first.
    private static async Task<IResult> List(
        [AsParameters] ProposalListQuery query,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        ProposalService proposals,
        CancellationToken cancellationToken)
    {
        ProposalStatus? status = null;
        if (query.Status is not null)
        {
            if (!Enum.GetValues<ProposalStatus>().Any(known => WireName(known) == query.Status))
            {
                return ApiProblem.BadRequest(ProposalErrors.InvalidStatus);
            }

            status = Enum.GetValues<ProposalStatus>().First(known => WireName(known) == query.Status);
        }

        if (query.Kind is not null && proposals.FindKind(query.Kind) is null)
        {
            return ApiProblem.BadRequest(ProposalErrors.UnknownKind);
        }

        var visible = VisibleTo(user, db)
            .Where(proposal => (status == null || proposal.Status == status) && (query.Kind == null || proposal.Kind == query.Kind));
        var ordered = status == ProposalStatus.Open
            ? visible.OrderBy(proposal => proposal.Id)
            : visible.OrderByDescending(proposal => proposal.Id);
        var rows = await WithMaker(ordered.Take(MaxListed), db).ToListAsync(cancellationToken);
        return TypedResults.Ok(rows.ConvertAll(row => ToListItem(row.Proposal, row.MadeBy)));
    }

    private static Task<IResult> Get(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        ProposalService proposals,
        CancellationToken cancellationToken) => RespondAsync(id, user, db, proposals, cancellationToken);

    private static async Task<IResult> Accept(
        Guid id,
        AcceptProposalRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        ProposalService proposals,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(request.ContentHash))
        {
            return ApiProblem.BadRequest(ProposalErrors.HashNeeded);
        }

        var note = ReadNote(request.Note);
        if (note is null && !string.IsNullOrWhiteSpace(request.Note))
        {
            return ApiProblem.BadRequest(ProposalErrors.InvalidNote);
        }

        var result = await proposals.AcceptAsync(id, request.ContentHash, request.EvenIfNewer, note, cancellationToken);
        return Refused(result) ?? await RespondAsync(id, user, db, proposals, cancellationToken);
    }

    private static async Task<IResult> Decline(
        Guid id,
        DeclineProposalRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        ProposalService proposals,
        CancellationToken cancellationToken)
    {
        if (ReadNote(request.Note) is not { } note)
        {
            return ApiProblem.BadRequest(ProposalErrors.InvalidNote);
        }

        return Refused(await proposals.DeclineAsync(id, note, cancellationToken))
            ?? await RespondAsync(id, user, db, proposals, cancellationToken);
    }

    // Everyone except the admin finds only their own, so someone else's id answers like an unknown one.
    private static IQueryable<ContentProposal> VisibleTo(ClaimsPrincipal user, DreamyLearnDbContext db)
    {
        var staffId = user.GetStaffId();
        return user.FindStaffRole() == StaffRole.Admin
            ? db.ContentProposals.AsNoTracking()
            : db.ContentProposals.AsNoTracking().Where(proposal => proposal.StaffId == staffId);
    }

    private static IQueryable<ProposalRow> WithMaker(IQueryable<ContentProposal> proposals, DreamyLearnDbContext db) =>
        proposals.Select(proposal => new ProposalRow(
            proposal,
            db.StaffUsers.Where(staff => staff.Id == proposal.StaffId).Select(staff => staff.Name ?? staff.Email).FirstOrDefault()));

    private static async Task<IResult> RespondAsync(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        ProposalService proposals,
        CancellationToken cancellationToken)
    {
        var row = await WithMaker(VisibleTo(user, db).Where(proposal => proposal.Id == id), db).FirstOrDefaultAsync(cancellationToken);
        if (row is null)
        {
            return ApiProblem.Create(StatusCodes.Status404NotFound, "Proposal not found.", ProposalErrors.NotFound);
        }

        var proposal = row.Proposal;
        var isOpen = proposal.Status == ProposalStatus.Open;
        var keys = proposals.KindOf(proposal).PicturesOf(proposal.ContentJson).Select(PictureFiles.KeyOf).ToList();
        var pictures = await db.MediaAssets.AsNoTracking()
            .UsableBy(proposal.StaffId)
            .Where(asset => keys.Contains(asset.R2Key))
            .Select(asset => new { asset.R2Key, asset.Id })
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(new ProposalResponse(
            ToListItem(proposal, row.MadeBy),
            JsonElement.Parse(proposal.ContentJson),
            LessonJson.Hash(proposal.ContentJson),
            isOpen && await proposals.HasNewerStateAsync(proposal, cancellationToken),
            pictures.ConvertAll(asset => new ProposalPicture(PictureFiles.NameOf(asset.R2Key), asset.Id)),
            isOpen ? await proposals.FindProblemsAsync(proposal, cancellationToken) : [],
            proposal.MadeId));
    }

    private static string? ReadNote(string? note) => PlainText.Read(note, ContentProposal.MaxNoteLength, allowLines: true);

    private static ProblemHttpResult? Refused(ProposalResult result) => result.Error switch
    {
        null => null,
        ProposalErrors.NotFound => ApiProblem.Create(StatusCodes.Status404NotFound, "Proposal not found.", ProposalErrors.NotFound),
        var error => Conflict(error, result.Problems),
    };

    private static ProblemHttpResult Conflict(string error, IReadOnlyList<ContentProblem>? problems = null) => TypedResults.Problem(
        title: "The proposal cannot be decided like this.",
        statusCode: StatusCodes.Status409Conflict,
        extensions: new Dictionary<string, object?> { ["errors"] = new[] { error }, ["problems"] = problems ?? [] });

    private static ProposalListItem ToListItem(ContentProposal proposal, string? madeBy) => new(
        proposal.Id,
        proposal.Kind,
        proposal.Title,
        WireName(proposal.Status),
        madeBy,
        proposal.MadeWith,
        proposal.CreatedAt,
        proposal.UpdatedAt,
        proposal.DecidedAt,
        proposal.Note);

    private static string WireName(ProposalStatus status) => status switch
    {
        ProposalStatus.Open => "open",
        ProposalStatus.Accepted => "accepted",
        ProposalStatus.Declined => "declined",
        ProposalStatus.Withdrawn => "withdrawn",
        _ => throw new ArgumentOutOfRangeException(nameof(status), status, null),
    };

    private sealed record ProposalRow(ContentProposal Proposal, string? MadeBy);
}
