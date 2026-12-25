using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.StaffAuth;

public static class StaffSessions
{
    // Call it with the account locked (StaffAccountLock). The new round refuses access tokens that are already out.
    public static async Task EndAllAsync(DreamyLearnDbContext db, StaffUser staff, DateTimeOffset now, CancellationToken cancellationToken)
    {
        staff.SessionRound++;
        await db.SaveChangesAsync(cancellationToken);

        // A refresh that is running meanwhile may still add a token, so this repeats until none is left.
        int revoked;
        do
        {
            revoked = await db.RefreshTokens
                .Where(token => token.ParentId == staff.Id && token.AccountKind == AccountKind.Staff && token.RevokedAt == null)
                .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, (DateTimeOffset?)now), cancellationToken);
        }
        while (revoked > 0);
    }
}
