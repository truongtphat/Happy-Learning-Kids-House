using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Mcp;

/// <summary>Counts first and works afterwards, so many calls at the same moment cannot pass.</summary>
public sealed class CallLimits(DreamyLearnDbContext db, TimeProvider clock)
{
    public const int PerMinute = 60;
    public const int PerDay = 1_000;
    public const int PerDayOfGuest = 300;
    public const int PerDayOfAllTogether = 5_000;
    public const int AdminFactor = 10;
    public const int RefusedUntilPause = 50;

    private static readonly Guid _everyone = Guid.Empty;
    private static readonly TimeSpan _refusedWindow = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan _keep = TimeSpan.FromDays(2);

    /// <returns>Why the call is refused, or null.</returns>
    public async Task<string?> CountAsync(McpCaller caller, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var isAdmin = caller.Role == StaffRole.Admin;
        var factor = isAdmin ? AdminFactor : 1;
        if (await RefusedLatelyAsync(caller, now, cancellationToken) >= RefusedUntilPause * factor)
        {
            return McpErrors.ConnectionPaused;
        }

        if (await AddAsync(caller.StaffId, AiCountWindow.Minute, StartOf(now, TimeSpan.FromMinutes(1)), cancellationToken) > PerMinute * factor)
        {
            return McpErrors.LimitReached;
        }

        var day = StartOf(now, TimeSpan.FromDays(1));
        var perDay = caller.Role == StaffRole.Guest ? PerDayOfGuest : PerDay * factor;
        if (await AddAsync(caller.StaffId, AiCountWindow.Day, day, cancellationToken) > perDay)
        {
            return McpErrors.DayLimitReached;
        }

        // The admin's calls do not count here, so nobody can use up the admin's day.
        return !isAdmin && await AddAsync(_everyone, AiCountWindow.Day, day, cancellationToken) > PerDayOfAllTogether
            ? McpErrors.DayLimitReached
            : null;
    }

    // Counted in the current and the last ten minutes: whoever stops calling is let in again, whoever goes on stays out.
    public async Task NoteRefusedAsync(McpCaller caller, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var start = StartOf(now, _refusedWindow);
        // Each call gets its own number, so exactly one of many at the same moment reaches the limit and writes the log.
        var number = await AddAsync(caller.ConnectionId, AiCountWindow.Refused, start, cancellationToken)
            + await RefusedAsync(caller, start - _refusedWindow, start, cancellationToken);
        var limit = RefusedUntilPause * (caller.Role == StaffRole.Admin ? AdminFactor : 1);
        if (number == limit)
        {
            SecurityLog.Add(db, SecurityEvents.AiToolPaused, now, caller.StaffId);
            await db.SaveChangesAsync(cancellationToken);
        }
    }

    public static Task<int> DeleteOldAsync(DreamyLearnDbContext db, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var limit = now - _keep;
        return db.AiCallCounts.Where(count => count.StartsAt < limit).ExecuteDeleteAsync(cancellationToken);
    }

    private Task<int> RefusedLatelyAsync(McpCaller caller, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var start = StartOf(now, _refusedWindow);
        return RefusedAsync(caller, start - _refusedWindow, start + _refusedWindow, cancellationToken);
    }

    private Task<int> RefusedAsync(McpCaller caller, DateTimeOffset from, DateTimeOffset until, CancellationToken cancellationToken) =>
        db.AiCallCounts
            .Where(count => count.Who == caller.ConnectionId && count.Window == AiCountWindow.Refused && count.StartsAt >= from && count.StartsAt < until)
            .SumAsync(count => count.Calls, cancellationToken);

    // One statement adds and reads, so two calls never see the same number.
    private async Task<int> AddAsync(Guid who, AiCountWindow window, DateTimeOffset startsAt, CancellationToken cancellationToken) =>
        (await db.Database.SqlQuery<int>(
            $"""
            INSERT INTO ai_call_count AS count (who, "window", starts_at, calls)
            VALUES ({who}, {window.ToString()}, {startsAt}, 1)
            ON CONFLICT (who, "window", starts_at) DO UPDATE SET calls = count.calls + 1
            RETURNING calls AS "Value"
            """).ToListAsync(cancellationToken)).Single();

    private static DateTimeOffset StartOf(DateTimeOffset now, TimeSpan window) =>
        new(now.UtcTicks - (now.UtcTicks % window.Ticks), TimeSpan.Zero);
}
