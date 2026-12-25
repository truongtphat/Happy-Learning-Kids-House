using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Mcp.Usage;

public static class UsageEndpoints
{
    public const string InvalidDays = "invalid_days";

    private const int DefaultDays = 30;

    // Tools whose answer names something new, and those that send or change it again.
    private static readonly string[] _making =
        ["create_lesson", "start_lesson_version", "propose_level", "propose_scene", "propose_coloring_picture", "propose_crayons", "propose_idea"];
    private static readonly string[] _rounds = ["submit_lesson", "update_proposal"];

    public static IEndpointRouteBuilder MapUsageEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/staff/ai-usage", Get)
            .WithName("GetAiUsage")
            .WithTags("Staff AI access")
            .RequireAuthorization(StaffPolicies.OwnWork)
            .Produces<UsageResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        return endpoints;
    }

    // Everyone except the admin gets only their own numbers.
    private static async Task<IResult> Get(
        [AsParameters] UsageQuery query,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var to = query.To ?? DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);
        var from = query.From ?? to.AddDays(1 - DefaultDays);
        if (from > to || to.DayNumber - from.DayNumber >= UsageCleanup.KeepTotalsDays)
        {
            return ApiProblem.BadRequest(InvalidDays);
        }

        var isAdmin = user.FindStaffRole() == StaffRole.Admin;
        var staffId = user.GetStaffId();
        var since = new DateTimeOffset(from, TimeOnly.MinValue, TimeSpan.Zero);
        var until = new DateTimeOffset(to.AddDays(1), TimeOnly.MinValue, TimeSpan.Zero);
        var days = db.AiUsageDays.AsNoTracking().Where(total => (isAdmin || total.StaffId == staffId) && total.Day >= from && total.Day <= to);
        var calls = db.AiCalls.AsNoTracking().Where(call => (isAdmin || call.StaffId == staffId) && call.At >= since && call.At < until);

        return TypedResults.Ok(new UsageResponse(
            from,
            to,
            await ReadTotalsAsync(days, db, cancellationToken),
            await ReadProblemsAsync(calls, cancellationToken),
            await ReadWorkAsync(calls, db, cancellationToken)));
    }

    private static Task<List<UsageTotal>> ReadTotalsAsync(IQueryable<AiUsageDay> days, DreamyLearnDbContext db, CancellationToken cancellationToken) => (
        from total in days
        join staff in db.StaffUsers on total.StaffId equals staff.Id
        orderby total.Day, total.StaffId, total.Client, total.Tool
        select new UsageTotal(
            total.Day,
            staff.Id,
            staff.Name ?? staff.Email,
            total.Client,
            staff.Role == StaffRole.Guest,
            total.Tool,
            total.Calls,
            total.Problems,
            total.Refused,
            total.Failed,
            total.TotalMs)).ToListAsync(cancellationToken);

    private static async Task<List<UsageProblem>> ReadProblemsAsync(IQueryable<AiCall> calls, CancellationToken cancellationToken)
    {
        var problems = await calls
            .Where(call => call.Code != null)
            .GroupBy(call => new { call.Tool, call.Code })
            .Select(group => new { group.Key.Tool, group.Key.Code, Count = group.Count() })
            .ToListAsync(cancellationToken);
        return problems
            .OrderByDescending(problem => problem.Count)
            .ThenBy(problem => problem.Tool, StringComparer.Ordinal)
            .Select(problem => new UsageProblem(problem.Tool, problem.Code!, problem.Count))
            .ToList();
    }

    private static async Task<List<UsageWork>> ReadWorkAsync(IQueryable<AiCall> calls, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var done = calls.Where(call => call.Outcome == AiCallOutcome.Done && call.ItemId != null);
        var made = await done
            .Where(call => _making.Contains(call.Tool))
            .Select(call => new { call.StaffId, ItemId = call.ItemId!.Value })
            .Distinct()
            .ToListAsync(cancellationToken);
        var ids = made.ConvertAll(item => item.ItemId);
        var lessons = await db.LessonVersions.AsNoTracking()
            .Where(version => ids.Contains(version.Id))
            .Select(version => new { version.Id, version.Status, WasSentBack = version.ReviewNote != null })
            .ToDictionaryAsync(version => version.Id, version => StateOf(version.Status, version.WasSentBack), cancellationToken);
        var proposals = await db.ContentProposals.AsNoTracking()
            .Where(proposal => ids.Contains(proposal.Id))
            .Select(proposal => new { proposal.Id, proposal.Status })
            .ToDictionaryAsync(proposal => proposal.Id, proposal => StateOf(proposal.Status), cancellationToken);
        var rounds = await done
            .Where(call => _rounds.Contains(call.Tool))
            .GroupBy(call => call.ItemId!.Value)
            .Select(group => new { Id = group.Key, Count = group.Count() })
            .ToDictionaryAsync(group => group.Id, group => group.Count, cancellationToken);
        var staffIds = made.Select(item => item.StaffId).Distinct().ToList();
        var names = await db.StaffUsers.AsNoTracking()
            .Where(staff => staffIds.Contains(staff.Id))
            .Select(staff => new { staff.Id, Name = staff.Name ?? staff.Email })
            .ToDictionaryAsync(staff => staff.Id, staff => staff.Name, cancellationToken);

        return made.GroupBy(item => item.StaffId).Select(group =>
        {
            var states = group.Select(item => (item.ItemId, State: lessons.TryGetValue(item.ItemId, out var lesson)
                ? lesson
                : proposals.GetValueOrDefault(item.ItemId, WorkState.Draft))).ToList();
            var accepted = states.Where(item => item.State == WorkState.Accepted).ToList();
            return new UsageWork(
                group.Key,
                names.GetValueOrDefault(group.Key),
                states.Count,
                states.Count(item => item.State == WorkState.Waiting),
                accepted.Count,
                states.Count(item => item.State == WorkState.Declined),
                states.Count(item => item.State == WorkState.Withdrawn),
                // A proposal is sent when it is made; a lesson with its first submit.
                accepted.Sum(item => rounds.GetValueOrDefault(item.ItemId) + (proposals.ContainsKey(item.ItemId) ? 1 : 0)));
        }).ToList();
    }

    private static WorkState StateOf(LessonVersionStatus status, bool wasSentBack) => status switch
    {
        LessonVersionStatus.Published or LessonVersionStatus.Archived => WorkState.Accepted,
        LessonVersionStatus.InReview => WorkState.Waiting,
        _ => wasSentBack ? WorkState.Declined : WorkState.Draft,
    };

    private static WorkState StateOf(ProposalStatus status) => status switch
    {
        ProposalStatus.Accepted => WorkState.Accepted,
        ProposalStatus.Declined => WorkState.Declined,
        ProposalStatus.Withdrawn => WorkState.Withdrawn,
        _ => WorkState.Waiting,
    };

    private enum WorkState
    {
        Draft,
        Waiting,
        Accepted,
        Declined,
        Withdrawn,
    }
}
