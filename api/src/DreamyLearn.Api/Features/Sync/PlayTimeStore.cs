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
        var playByDay = PlayDayRules.ValidDays(playTime?.Days ?? [], now);
        if (playTime is null || playByDay.Count == 0)
        {
            return;
        }

        var days = playByDay.Keys.ToList();
        var rows = await db.ChildPlayDays
            .Where(entry => entry.ChildId == childId && days.Contains(entry.Day))
            .ToListAsync(cancellationToken);

        foreach (var (day, sent) in playByDay)
        {
            var row = rows.Find(entry => entry.Day == day && entry.SourceId == playTime.SourceId);
            if (row is not null)
            {
                (row.Seconds, row.ArtSeconds, row.Drawings) = PlayDayRules.Merge(new DayPlay(row.Seconds, row.ArtSeconds, row.Drawings), sent);
                row.UpdatedAt = now;
            }
            else if (rows.Count(entry => entry.Day == day) < MaxSourcesPerDay)
            {
                db.ChildPlayDays.Add(new ChildPlayDay
                {
                    ChildId = childId,
                    Day = day,
                    SourceId = playTime.SourceId,
                    Seconds = sent.Seconds,
                    ArtSeconds = sent.ArtSeconds,
                    Drawings = sent.Drawings,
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
        var playElsewhere = await db.ChildPlayDays
            .AsNoTracking()
            .Where(entry => entry.ChildId == childId && entry.Day == today && (ownSource == null || entry.SourceId != ownSource))
            .Select(entry => new DayPlay(entry.Seconds, 0, 0))
            .ToListAsync(cancellationToken);

        return new PlayedElsewhere(PlayDayRules.Format(today), PlayDayRules.DayTotal(playElsewhere).Seconds);
    }
}
