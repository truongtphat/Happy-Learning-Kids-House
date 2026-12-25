using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Mcp.Usage;

public static class UsageCleanup
{
    public const int KeepCallsDays = 90;
    public const int KeepTotalsDays = 400;

    public static async Task DeleteOldAsync(DreamyLearnDbContext db, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var callsBefore = now.AddDays(-KeepCallsDays);
        var totalsBefore = DateOnly.FromDateTime(now.UtcDateTime).AddDays(-KeepTotalsDays);
        await db.AiCalls.Where(call => call.At < callsBefore).ExecuteDeleteAsync(cancellationToken);
        await db.AiUsageDays.Where(total => total.Day < totalsBefore).ExecuteDeleteAsync(cancellationToken);
        await CallLimits.DeleteOldAsync(db, now, cancellationToken);
    }
}
