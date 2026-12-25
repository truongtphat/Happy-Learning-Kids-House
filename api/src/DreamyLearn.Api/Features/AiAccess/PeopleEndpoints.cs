using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Features.StaffAuth.SecondStep;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.AiAccess;

public static class PeopleEndpoints
{
    public static IEndpointRouteBuilder MapPeopleEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/ai-access/people")
            .WithTags("Staff AI access")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        group.MapGet("", List).WithName("ListPeople").Produces<IReadOnlyList<PersonResponse>>();

        var one = group.MapGroup("/{id:guid}")
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
        one.MapPost("/approve", Approve).WithName("ApprovePerson").RequireFreshPassword().Produces<PersonResponse>();
        one.MapPost("/decline", Decline).WithName("DeclinePerson").Produces<PersonResponse>();
        one.MapPatch("", Change).WithName("ChangePerson").Produces<PersonResponse>();

        return endpoints;
    }

    private static async Task<Ok<List<PersonResponse>>> List(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var people = await db.StaffUsers.AsNoTracking()
            .Where(staff => staff.Role != StaffRole.Guest)
            .OrderByDescending(staff => staff.RequestedAt)
            .ThenBy(staff => staff.Id)
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(people.Select(ToResponse).ToList());
    }

    private static Task<IResult> Approve(
        Guid id,
        ApproveRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var areas = AiAreas.Read(request.Areas);
        if (areas is null)
        {
            return Task.FromResult<IResult>(ApiProblem.BadRequest(AiAccessErrors.InvalidAreas));
        }

        return ChangeLockedAsync(db, id, person =>
        {
            if (person is not { Role: StaffRole.Contributor, AccessState: AccessState.Waiting, CheckWord: { } checkWord })
            {
                return Conflict(AiAccessErrors.NotWaiting);
            }

            var now = clock.GetUtcNow();
            var adminId = user.GetStaffId();
            if (!CheckWord.Matches(checkWord, request.CheckWord))
            {
                person.CheckMisses++;
                SecurityLog.Add(db, SecurityEvents.CheckWordWrong, now, id, adminId);
                if (person.CheckMisses >= CheckWord.MaxMisses)
                {
                    Decide(person, AccessState.Declined, now);
                    SecurityLog.Add(db, SecurityEvents.AccessDeclined, now, id, adminId, SecurityEvents.CheckWordWrong);
                }

                return ApiProblem.BadRequest(AiAccessErrors.WrongCheckWord);
            }

            Decide(person, AccessState.Approved, now);
            person.Areas = areas;
            SecurityLog.Add(db, SecurityEvents.AccessApproved, now, id, adminId, string.Join(',', areas));
            return null;
        }, cancellationToken);
    }

    private static Task<IResult> Decline(
        Guid id,
        DeclineRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var note = PlainText.Read(request.Note, AccessRequestEndpoints.MaxTextLength, allowLines: true);
        if (note is null)
        {
            return Task.FromResult<IResult>(ApiProblem.BadRequest(AiAccessErrors.InvalidNote));
        }

        return ChangeLockedAsync(db, id, person =>
        {
            if (person is not { Role: StaffRole.Contributor, AccessState: AccessState.Waiting })
            {
                return Conflict(AiAccessErrors.NotWaiting);
            }

            var now = clock.GetUtcNow();
            Decide(person, AccessState.Declined, now);
            person.Note = note;
            SecurityLog.Add(db, SecurityEvents.AccessDeclined, now, id, user.GetStaffId());
            return null;
        }, cancellationToken);
    }

    private static Task<IResult> Change(
        Guid id,
        ChangePersonRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var areas = AiAreas.Read(request.Areas);
        if (request.Areas is not null && areas is null)
        {
            return Task.FromResult<IResult>(ApiProblem.BadRequest(AiAccessErrors.InvalidAreas));
        }

        if (areas is null && request.Paused is null)
        {
            return Task.FromResult<IResult>(ApiProblem.BadRequest(AiAccessErrors.NothingToChange));
        }

        // Pausing must always be quick; only giving rights needs the password again.
        if ((areas is not null || request.Paused is false) && !FreshPassword.IsFresh(user, clock.GetUtcNow()))
        {
            return Task.FromResult<IResult>(FreshPassword.Problem());
        }

        return ChangeLockedAsync(db, id, person =>
        {
            if (!CanBeChanged(person))
            {
                return Conflict(AiAccessErrors.NotApproved);
            }

            var now = clock.GetUtcNow();
            var adminId = user.GetStaffId();
            if (areas is not null)
            {
                person.Areas = areas;
                SecurityLog.Add(db, SecurityEvents.AreasChanged, now, id, adminId, string.Join(',', areas));
            }

            if (request.Paused is { } isPaused)
            {
                person.AccessState = isPaused ? AccessState.Paused : AccessState.Approved;
                SecurityLog.Add(db, isPaused ? SecurityEvents.AccessPaused : SecurityEvents.AccessResumed, now, id, adminId);
            }

            return null;
        }, cancellationToken);
    }

    // The admin has every area. A waiting or declined person cannot be let in this way, because it asks for no check word.
    private static bool CanBeChanged(StaffUser person) => person.Role switch
    {
        StaffRole.Author or StaffRole.Reviewer => true,
        StaffRole.Contributor => person.AccessState is AccessState.Approved or AccessState.Paused,
        _ => false,
    };

    private static void Decide(StaffUser person, AccessState state, DateTimeOffset now)
    {
        person.AccessState = state;
        person.DecidedAt = now;
        person.CheckWord = null;
    }

    // One change after the other, so tries with a wrong check word are all counted. Saves also when `change` returns a problem.
    private static async Task<IResult> ChangeLockedAsync(
        DreamyLearnDbContext db,
        Guid id,
        Func<StaffUser, ProblemHttpResult?> change,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await AiAccessLock.TakeToEndAccessAsync(db, cancellationToken);
        var person = await StaffAccountLock.TakeAsync(db, id, cancellationToken);
        if (person is null or { Role: StaffRole.Guest })
        {
            return ApiProblem.Create(StatusCodes.Status404NotFound, "Not found.", AiAccessErrors.NotFound);
        }

        var problem = change(person);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return problem is null ? TypedResults.Ok(ToResponse(person)) : problem;
    }

    private static ProblemHttpResult Conflict(string code) =>
        ApiProblem.Create(StatusCodes.Status409Conflict, "This cannot be changed now.", code);

    // Never the check word: the admin must hear it from the person.
    private static PersonResponse ToResponse(StaffUser person) => new(
        person.Id,
        person.Name,
        person.Email,
        AccountClaims.ValueOf(person.Role),
        person.AccessState is { } state ? AccountClaims.ValueOf(state) : null,
        person.Role == StaffRole.Admin ? AiAreas.All : person.Areas,
        person.Reason,
        person.Note,
        person.RequestedAt,
        person.DecidedAt);
}
