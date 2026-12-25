using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.AiAccess;

public static class AiAccessCleanup
{
    private static readonly TimeSpan _keepWaiting = TimeSpan.FromDays(30);
    private static readonly TimeSpan _keepDeclined = TimeSpan.FromDays(90);
    private static readonly TimeSpan _keepLog = TimeSpan.FromDays(180);

    // Requests go together with their account. These people were never let in, so no work of theirs is lost.
    public static async Task<int> DeleteOldAsync(DreamyLearnDbContext db, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var waitingSince = now - _keepWaiting;
        var declinedSince = now - _keepDeclined;
        var logSince = now - _keepLog;

        await db.PasswordResets.Where(reset => reset.ExpiresAt < now).ExecuteDeleteAsync(cancellationToken);
        await db.SecurityEvents.Where(entry => entry.At < logSince).ExecuteDeleteAsync(cancellationToken);
        return await db.StaffUsers
            .Where(staff => staff.Role == StaffRole.Contributor
                && ((staff.AccessState == AccessState.Waiting && staff.RequestedAt < waitingSince)
                    || (staff.AccessState == AccessState.Declined && staff.DecidedAt < declinedSince)))
            .ExecuteDeleteAsync(cancellationToken);
    }
}
