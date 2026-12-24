using System.Globalization;

namespace DreamyLearn.Api.Features.Sync;

// ArtSeconds are part of Seconds.
public readonly record struct DayPlay(int Seconds, int ArtSeconds = 0, int Drawings = 0);

public static class PlayDayRules
{
    public const string TooManyPlayDays = "too_many_play_days";
    public const int MaxDaysPerRequest = 31;

    private const string DayFormat = "yyyy-MM-dd";
    private const int MaxSecondsPerDay = 86400;
    private const int MaxDrawingsPerDay = 200;
    private const int MaxDaysInFuture = 1;
    private const int MaxDaysInPast = 400;

    // A device with a wrong clock can send impossible days: they are skipped, so its progress is still saved.
    public static IReadOnlyDictionary<DateOnly, DayPlay> ValidDays(IEnumerable<PlayDay?> playDays, DateTimeOffset now)
    {
        var playByDay = new Dictionary<DateOnly, DayPlay>();
        foreach (var playDay in playDays)
        {
            if (playDay is not null && ParseDay(playDay.Date) is { } day && IsPossible(day, playDay.Seconds, now))
            {
                playByDay[day] = Merge(playByDay.GetValueOrDefault(day), Cut(playDay));
            }
        }

        return playByDay;
    }

    private static bool IsPossible(DateOnly day, int seconds, DateTimeOffset now)
    {
        var utcToday = DateOnly.FromDateTime(now.UtcDateTime);
        return day <= utcToday.AddDays(MaxDaysInFuture)
            && day >= utcToday.AddDays(-MaxDaysInPast)
            && seconds is >= 0 and <= MaxSecondsPerDay;
    }

    // A wrong art value never costs the child the time of the day.
    private static DayPlay Cut(PlayDay sent) => new(
        sent.Seconds,
        Math.Clamp(sent.ArtSeconds, 0, sent.Seconds),
        Math.Clamp(sent.Drawings, 0, MaxDrawingsPerDay));

    // Two devices used at the same moment both count, but a day never has more than 24 hours.
    public static DayPlay DayTotal(IReadOnlyCollection<DayPlay> perSource) => new(
        Math.Min(perSource.Sum(play => play.Seconds), MaxSecondsPerDay),
        Math.Min(perSource.Sum(play => play.ArtSeconds), MaxSecondsPerDay),
        perSource.Sum(play => play.Drawings));

    public static string Format(DateOnly day) => day.ToString(DayFormat, CultureInfo.InvariantCulture);

    // The device knows its own date; a date no time zone can have now falls back to UTC.
    public static DateOnly LocalToday(string? deviceDate, DateTimeOffset now)
    {
        var utcToday = DateOnly.FromDateTime(now.UtcDateTime);
        return ParseDay(deviceDate) is { } day && Math.Abs(day.DayNumber - utcToday.DayNumber) <= MaxDaysInFuture ? day : utcToday;
    }

    public static DateOnly? ParseDay(string? date) =>
        DateOnly.TryParseExact(date, DayFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)
            ? day
            : null;

    public static DayPlay Merge(DayPlay existing, DayPlay sent) => new(
        Math.Max(existing.Seconds, sent.Seconds),
        Math.Max(existing.ArtSeconds, sent.ArtSeconds),
        Math.Max(existing.Drawings, sent.Drawings));
}
