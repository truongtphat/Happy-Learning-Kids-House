using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Access;

public static class ChildAccessReader
{
    public static async Task<AccessPass?> FindCurrentPassAsync(DreamyLearnDbContext db, Guid childId, CancellationToken cancellationToken) =>
        AccessPassRules.Current(await db.AccessPasses
            .AsNoTracking()
            .Where(pass => pass.ChildId == childId && pass.EndedAt == null)
            .ToListAsync(cancellationToken));

    public static async Task<ChildAccess> ReadAsync(
        DreamyLearnDbContext db,
        Guid childId,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var pass = await FindCurrentPassAsync(db, childId, cancellationToken);
        var settings = await (
            from child in db.ChildProfiles
            join parent in db.ParentAccounts on child.ParentId equals parent.Id
            where child.Id == childId
            select new { parent.GrownUpPinHash, child.DailyLimitMinutes })
            .FirstOrDefaultAsync(cancellationToken);

        return new ChildAccess(pass?.EndsAt, now, settings?.GrownUpPinHash, settings?.DailyLimitMinutes ?? 0);
    }

    // Renewals are saved by id, so a retried sync stores each one once.
    public static async Task SaveRenewalsAsync(
        DreamyLearnDbContext db,
        Guid childId,
        IReadOnlyList<DeviceRenewal> renewals,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var ids = renewals.Select(renewal => renewal.Id).ToList();
        if (ids.Count == 0)
        {
            return;
        }

        var knownIds = await db.AccessPasses.Where(pass => ids.Contains(pass.Id)).Select(pass => pass.Id).ToListAsync(cancellationToken);
        var passes = await db.AccessPasses.AsNoTracking().Where(pass => pass.ChildId == childId).ToListAsync(cancellationToken);
        foreach (var renewal in renewals.DistinctBy(renewal => renewal.Id))
        {
            if (knownIds.Contains(renewal.Id) || !AccessPassRules.IsValidRenewal(renewal, now))
            {
                continue;
            }

            db.AccessPasses.Add(new AccessPass
            {
                Id = renewal.Id,
                ChildId = childId,
                CreatedAt = renewal.CreatedAt.ToUniversalTime(),
                EndsAt = renewal.EndsAt.ToUniversalTime(),
                EndedAt = AccessPassRules.IsOverruled(renewal, passes) ? now : null,
                RenewedOnDevice = true,
            });
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
