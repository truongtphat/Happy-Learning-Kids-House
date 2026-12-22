using System.Globalization;

namespace DreamyLearn.Api.Features.Sync;

public static class PlayDayRules
{
    public const string InvalidPlayDay = "invalid_play_day";

    private const string DayFormat = "yyyy-MM-dd";
    private const int MaxSecondsPerDay = 86400;
    private const int MaxDaysInFuture = 1;
    private const int MaxDaysInPast = 400;

    public static string? Validate(PlayDay playDay, DateTimeOffset now)
    {
        var day = ParseDay(playDay.Date);
        if (day is null)
        {
            return InvalidPlayDay;
        }

        var utcToday = DateOnly.FromDateTime(now.UtcDateTime);
        if (day > utcToday.AddDays(MaxDaysInFuture) || day < utcToday.AddDays(-MaxDaysInPast))
        {
            return InvalidPlayDay;
        }

        return playDay.Seconds is < 0 or > MaxSecondsPerDay ? InvalidPlayDay : null;
    }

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
