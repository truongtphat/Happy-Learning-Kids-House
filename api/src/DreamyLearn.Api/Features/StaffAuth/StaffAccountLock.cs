using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.StaffAuth;

public static class StaffAccountLock
{
    // Needs an open transaction. Others who want to change this account wait until it ends, and then see the result.
    public static Task<StaffUser?> TakeAsync(DreamyLearnDbContext db, Guid staffId, CancellationToken cancellationToken) =>
        db.StaffUsers
            .FromSql($"SELECT * FROM staff_user WHERE id = {staffId} FOR UPDATE")
            .FirstOrDefaultAsync(cancellationToken);
}
