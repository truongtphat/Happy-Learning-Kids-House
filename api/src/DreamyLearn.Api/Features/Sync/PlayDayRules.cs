using System.Globalization;

namespace DreamyLearn.Api.Features.Sync;

public static class PlayDayRules
{
    public const string TooManyPlayDays = "too_many_play_days";
    public const int MaxDaysPerRequest = 31;

    private const string DayFormat = "yyyy-MM-dd";
    private const int MaxSecondsPerDay = 86400;
    private const int MaxDaysInFuture = 1;
    private const int MaxDaysInPast = 400;

    // A device with a wrong clock can send impossible days: they are skipped, so its progress is still saved.
    public static IReadOnlyDictionary<DateOnly, int> ValidDays(IEnumerable<PlayDay?> playDays, DateTimeOffset now)
    {
        var secondsByDay = new Dictionary<DateOnly, int>();
        foreach (var playDay in playDays)
        {
            if (playDay is not null && ParseDay(playDay.Date) is { } day && IsPossible(day, playDay.Seconds, now))
            {
                secondsByDay[day] = Merge(secondsByDay.GetValueOrDefault(day), playDay.Seconds);
            }
        }

        return secondsByDay;
    }

    private static bool IsPossible(DateOnly day, int seconds, DateTimeOffset now)
    {
        var utcToday = DateOnly.FromDateTime(now.UtcDateTime);
        return day <= utcToday.AddDays(MaxDaysInFuture)
            && day >= utcToday.AddDays(-MaxDaysInPast)
            && seconds is >= 0 and <= MaxSecondsPerDay;
    }

    // Two devices used at the same moment both count, but a day never has more than 24 hours.
    public static int DayTotal(IEnumerable<int> secondsPerSource) => Math.Min(secondsPerSource.Sum(), MaxSecondsPerDay);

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

    public static int Merge(int existing, int sent) => Math.Max(existing, sent);
}
