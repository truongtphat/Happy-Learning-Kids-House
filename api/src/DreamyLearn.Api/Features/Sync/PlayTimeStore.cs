using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Sync;

public static class PlayTimeStore
{
    private const int MaxSourcesPerDay = 20;

    public static async Task SaveAsync(
        DreamyLearnDbContext db,
        Guid childId,
        PlayTime? playTime,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var secondsByDay = PlayDayRules.ValidDays(playTime?.Days ?? [], now);
        if (playTime is null || secondsByDay.Count == 0)
        {
            return;
        }

        var days = secondsByDay.Keys.ToList();
        var rows = await db.ChildPlayDays
            .Where(entry => entry.ChildId == childId && days.Contains(entry.Day))
            .ToListAsync(cancellationToken);

        foreach (var (day, seconds) in secondsByDay)
        {
            var row = rows.Find(entry => entry.Day == day && entry.SourceId == playTime.SourceId);
            if (row is not null)
            {
                row.Seconds = PlayDayRules.Merge(row.Seconds, seconds);
                row.UpdatedAt = now;
            }
            else if (rows.Count(entry => entry.Day == day) < MaxSourcesPerDay)
            {
                db.ChildPlayDays.Add(new ChildPlayDay
                {
                    ChildId = childId,
                    Day = day,
                    SourceId = playTime.SourceId,
                    Seconds = seconds,
                    UpdatedAt = now,
                });
            }
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    // Without play time the caller is no known source, so every source counts as elsewhere.
    public static async Task<PlayedElsewhere> ReadElsewhereAsync(
        DreamyLearnDbContext db,
        Guid childId,
        PlayTime? playTime,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var today = PlayDayRules.LocalToday(playTime?.Today, now);
        var ownSource = playTime?.SourceId;
        var seconds = await db.ChildPlayDays
            .AsNoTracking()
            .Where(entry => entry.ChildId == childId && entry.Day == today && (ownSource == null || entry.SourceId != ownSource))
            .Select(entry => entry.Seconds)
            .ToListAsync(cancellationToken);

        return new PlayedElsewhere(PlayDayRules.Format(today), PlayDayRules.DayTotal(seconds));
    }
}
