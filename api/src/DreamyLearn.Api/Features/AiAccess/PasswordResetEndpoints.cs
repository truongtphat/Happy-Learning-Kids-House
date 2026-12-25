using System.Buffers.Text;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Features.StaffAuth.SecondStep;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.AiAccess;

public static class PasswordResetEndpoints
{
    private const int CodeBytes = 32;

    private static readonly TimeSpan _lifetime = TimeSpan.FromHours(24);

    public static IEndpointRouteBuilder MapPasswordResetEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/staff/ai-access/people/{id:guid}/password-link", CreateLink)
            .WithTags("Staff AI access")
            .WithName("CreatePasswordLink")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .RequireFreshPassword()
            .Produces<PasswordLinkResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
        endpoints.MapPost("/staff/password-reset", Reset)
            .WithTags("Staff")
            .WithName("ResetStaffPassword")
            .AllowAnonymous()
            .RequireRateLimiting(RateLimiting.AuthPolicy)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        return endpoints;
    }

    // Answers with the code only. The Studio puts it behind "#", the part of an address that is never sent to a server.
    private static async Task<IResult> CreateLink(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var person = await StaffAccountLock.TakeAsync(db, id, cancellationToken);
        if (person is null)
        {
            return ApiProblem.Create(StatusCodes.Status404NotFound, "Not found.", AiAccessErrors.NotFound);
        }

        if (person.Role != StaffRole.Contributor)
        {
            return ApiProblem.Create(StatusCodes.Status409Conflict, "Only for contributors.", AiAccessErrors.ContributorsOnly);
        }

        var now = clock.GetUtcNow();
        var code = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(CodeBytes));
        // Only the newest link works.
        await db.PasswordResets.Where(reset => reset.StaffId == id && reset.UsedAt == null).ExecuteDeleteAsync(cancellationToken);
        var stored = new PasswordReset { Hash = HashOf(code), StaffId = id, ExpiresAt = now + _lifetime };
        db.PasswordResets.Add(stored);
        SecurityLog.Add(db, SecurityEvents.PasswordLinkMade, now, id, user.GetStaffId());
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return TypedResults.Created((string?)null, new PasswordLinkResponse(code, stored.ExpiresAt));
    }

    private static async Task<IResult> Reset(
        PasswordResetRequest request,
        DreamyLearnDbContext db,
        PasswordHasher<StaffUser> passwordHasher,
        StaffSessions sessions,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        if (!AuthRequestValidator.IsValidPassword(request.Password))
        {
            return ApiProblem.BadRequest(AuthRequestValidator.WeakPassword);
        }

        var now = clock.GetUtcNow();
        var hash = HashOf(request.Code ?? string.Empty);
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // One database step: of many calls at once, only one uses the link.
        var used = await db.PasswordResets
            .Where(reset => reset.Hash == hash && reset.UsedAt == null && reset.ExpiresAt > now)
            .ExecuteUpdateAsync(setters => setters.SetProperty(reset => reset.UsedAt, (DateTimeOffset?)now), cancellationToken);
        if (used == 0)
        {
            return ApiProblem.BadRequest(AiAccessErrors.LinkNotValid);
        }

        var staffId = await db.PasswordResets.Where(reset => reset.Hash == hash).Select(reset => reset.StaffId).FirstAsync(cancellationToken);
        await AiAccessLock.TakeToEndAccessAsync(db, cancellationToken);
        var person = await StaffAccountLock.TakeAsync(db, staffId, cancellationToken);
        // The role may have changed since the link was made.
        if (person is not { Role: StaffRole.Contributor })
        {
            return ApiProblem.BadRequest(AiAccessErrors.LinkNotValid);
        }

        person.PasswordHash = passwordHasher.HashPassword(person, request.Password!);
        SecurityLog.Add(db, SecurityEvents.PasswordReset, now, staffId, staffId);
        await sessions.EndAllAsync(person, now, cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return TypedResults.NoContent();
    }

    private static string HashOf(string code) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(code)));
}
