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

        var today = DateOnly.FromDateTime(now.UtcDateTime);
        if (day > today.AddDays(MaxDaysInFuture) || day < today.AddDays(-MaxDaysInPast))
        {
            return InvalidPlayDay;
        }

        return playDay.Seconds is < 0 or > MaxSecondsPerDay ? InvalidPlayDay : null;
    }

    public static DateOnly? ParseDay(string? date) =>
        DateOnly.TryParseExact(date, DayFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)
            ? day
            : null;

    public static int Merge(int existing, int sent) => Math.Max(existing, sent);
}
