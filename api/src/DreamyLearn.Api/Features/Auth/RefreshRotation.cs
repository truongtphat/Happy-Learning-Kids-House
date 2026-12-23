using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Auth;

// The one place where a refresh token is swapped for a new one, for parents and staff.
public static class RefreshRotation
{
    // The app reads this code and tries once more with the token that the other tab received.
    private const string SupersededCode = "refresh_superseded";

    public static Task<RefreshToken?> FindAsync(
        DreamyLearnDbContext db,
        string tokenHash,
        AccountKind accountKind,
        CancellationToken cancellationToken) =>
        db.RefreshTokens
            .AsNoTracking()
            .FirstOrDefaultAsync(token => token.TokenHash == tokenHash && token.AccountKind == accountKind, cancellationToken);

    // `issueAsync` stores the new token and returns the answer, or null when the account is gone.
    public static async Task<IResult> RotateAsync(
        DreamyLearnDbContext db,
        string tokenHash,
        AccountKind accountKind,
        TimeSpan reuseGrace,
        Func<RefreshToken, DateTimeOffset, Task<AuthResponse?>> issueAsync,
        CancellationToken cancellationToken)
    {
        var stored = await FindAsync(db, tokenHash, accountKind, cancellationToken);
        if (stored is null)
        {
            return InvalidCredentials();
        }

        var now = DateTimeOffset.UtcNow;
        var state = RefreshTokenRules.Evaluate(stored, now, reuseGrace);
        if (state == RefreshTokenState.Valid)
        {
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            if (await TryClaimAsync(db, stored.Id, now, cancellationToken))
            {
                if (await issueAsync(stored, now) is { } session)
                {
                    await db.SaveChangesAsync(cancellationToken);
                    await transaction.CommitAsync(cancellationToken);
                    return TypedResults.Ok(session);
                }

                await RevokeFamilyAsync(db, stored.FamilyId, now, cancellationToken);
                await transaction.CommitAsync(cancellationToken);
                return InvalidCredentials();
            }

            // Another call used or ended it since it was read.
            await transaction.RollbackAsync(cancellationToken);
            stored = await FindAsync(db, tokenHash, accountKind, cancellationToken);
            state = stored is null ? RefreshTokenState.Revoked : RefreshTokenRules.Evaluate(stored, now, reuseGrace);
        }

        if (state == RefreshTokenState.Superseded)
        {
            return ApiProblem.Create(StatusCodes.Status401Unauthorized, "This session was refreshed a moment ago.", SupersededCode);
        }

        if (state == RefreshTokenState.Reused)
        {
            // A reused token means it was copied: end the whole session.
            await RevokeFamilyAsync(db, stored!.FamilyId, now, cancellationToken);
        }

        return InvalidCredentials();
    }

    // A refresh that is running while the session ends may still add a token, so this repeats until none is left.
    public static async Task RevokeFamilyAsync(
        DreamyLearnDbContext db,
        Guid familyId,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        int revoked;
        do
        {
            revoked = await db.RefreshTokens
                .Where(token => token.FamilyId == familyId && token.RevokedAt == null)
                .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, (DateTimeOffset?)now), cancellationToken);
        }
        while (revoked > 0);
    }

    // One database step: of many calls at once, only one changes the row.
    private static async Task<bool> TryClaimAsync(
        DreamyLearnDbContext db,
        Guid tokenId,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var claimed = await db.RefreshTokens
            .Where(token => token.Id == tokenId && token.UsedAt == null && token.RevokedAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.UsedAt, (DateTimeOffset?)now), cancellationToken);
        return claimed == 1;
    }

    private static ProblemHttpResult InvalidCredentials() =>
        ApiProblem.Create(StatusCodes.Status401Unauthorized, "Invalid credentials.", "invalid_credentials");
}
