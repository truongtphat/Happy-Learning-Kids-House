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

public static class GuestEndpoints
{
    public static IEndpointRouteBuilder MapGuestEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/ai-access/guests")
            .WithTags("Staff AI access")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        group.MapGet("", List).WithName("ListGuests").Produces<IReadOnlyList<GuestResponse>>();
        group.MapPost("", Add).WithName("AddGuest")
            .RequireFreshPassword()
            .Produces<NewGuestResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest);
        group.MapDelete("/{id:guid}", End).WithName("EndGuest")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status404NotFound);

        return endpoints;
    }

    private static async Task<Ok<List<GuestResponse>>> List(DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        TypedResults.Ok(await (
            from key in db.GuestKeys
            join guest in db.StaffUsers on key.StaffId equals guest.Id
            orderby key.CreatedAt descending, key.Id
            select new GuestResponse(guest.Id, guest.Name, guest.Areas, key.CreatedAt, key.ExpiresAt, key.LastUsedAt, key.EndedAt))
            .ToListAsync(cancellationToken));

    private static async Task<IResult> Add(
        NewGuestRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var name = PlainText.Read(request.Name, AccessRequestEndpoints.MaxNameLength);
        var areas = AiAreas.Read(request.Areas);
        var error = name is null ? AiAccessErrors.InvalidName
            : areas is null ? AiAccessErrors.InvalidAreas
            : request.Days is not { } chosenDays || !GuestKeyRules.IsValidDuration(chosenDays) ? AiAccessErrors.InvalidDuration
            : request.AcceptedTerms is not true ? AiAccessErrors.TermsRequired
            : null;
        if (error is not null)
        {
            return ApiProblem.BadRequest(error);
        }

        var now = clock.GetUtcNow();
        var guest = new StaffUser
        {
            Id = Guid.NewGuid(),
            Email = null,
            PasswordHash = null,
            Role = StaffRole.Guest,
            AccessState = AccessState.Approved,
            Name = name,
            Areas = areas!,
            TermsVersion = ContributorTerms.Current,
            DecidedAt = now,
        };
        var key = GuestKeyRules.Create();
        var expiresAt = now.AddDays(request.Days!.Value);
        db.StaffUsers.Add(guest);
        db.GuestKeys.Add(new GuestKey
        {
            Id = Guid.NewGuid(),
            StaffId = guest.Id,
            Hash = GuestKeyRules.HashOf(key)!,
            CreatedAt = now,
            ExpiresAt = expiresAt,
        });
        SecurityLog.Add(db, SecurityEvents.GuestAdded, now, guest.Id, user.GetStaffId(), string.Join(',', areas!));
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Created((string?)null, new NewGuestResponse(guest.Id, key, expiresAt));
    }

    // The guest stays in the list, because their work stays too. Ending twice is fine.
    private static async Task<IResult> End(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        if (!await db.GuestKeys.AnyAsync(key => key.StaffId == id, cancellationToken))
        {
            return ApiProblem.Create(StatusCodes.Status404NotFound, "Not found.", AiAccessErrors.NotFound);
        }

        var now = clock.GetUtcNow();
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await AiAccessLock.TakeToEndAccessAsync(db, cancellationToken);
        var ended = await db.GuestKeys
            .Where(key => key.StaffId == id && key.EndedAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(key => key.EndedAt, (DateTimeOffset?)now), cancellationToken);
        if (ended > 0)
        {
            SecurityLog.Add(db, SecurityEvents.GuestEnded, now, id, user.GetStaffId());
            await db.SaveChangesAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        return TypedResults.NoContent();
    }
}
