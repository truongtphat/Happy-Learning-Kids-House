using System.Globalization;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Metrics;

public static class MetricRules
{
    public const string InvalidMetrics = "invalid_metrics";
    public const int MaxCountersPerRequest = 20;
    public const int MaxCount = 500;
    public const int MaxDaysInPast = 7;

    private const string DayFormat = "yyyy-MM-dd";
    private const int MaxDaysInFuture = 1;
    private const int RetentionDays = 400;

    private static readonly HashSet<string> _devices = ["phone", "tablet", "desktop"];

    private static readonly Dictionary<string, HashSet<string>> _bucketsByName = new()
    {
        ["session_start"] = [string.Empty],
        ["lesson_start"] = [string.Empty],
        ["lesson_complete"] = [string.Empty],
        ["activity_retry"] = ["tap-choice", "listen-and-pick", "drag-match", "sequence", "count-objects"],
        ["load_time"] = ["<1s", "1-3s", "3-6s", ">6s"],
    };

    // Returns null when anything is outside the allow-lists; repeated counters are added up.
    public static IReadOnlyList<MetricCounter>? Parse(MetricsRequest request, DateTimeOffset now)
    {
        if (request.Counters is not { Count: > 0 and <= MaxCountersPerRequest } sent)
        {
            return null;
        }

        var today = DateOnly.FromDateTime(now.UtcDateTime);
        var counters = new List<MetricCounter>(sent.Count);
        foreach (var item in sent)
        {
            if (ParseCounter(item, today) is not { } counter)
            {
                return null;
            }

            counters.Add(counter);
        }

        // A fixed order means two concurrent requests lock rows in the same order and cannot deadlock.
        return counters
            .GroupBy(counter => (counter.Day, counter.Name, counter.Bucket, counter.Device))
            .OrderBy(group => group.Key.Day)
            .ThenBy(group => group.Key.Name, StringComparer.Ordinal)
            .ThenBy(group => group.Key.Bucket, StringComparer.Ordinal)
            .ThenBy(group => group.Key.Device, StringComparer.Ordinal)
            .Select(group => new MetricCounter
            {
                Day = group.Key.Day,
                Name = group.Key.Name,
                Bucket = group.Key.Bucket,
                Device = group.Key.Device,
                Count = group.Sum(counter => counter.Count),
            })
            .ToList();
    }

    public static DateOnly OldestKeptDay(DateTimeOffset now) =>
        DateOnly.FromDateTime(now.UtcDateTime).AddDays(-RetentionDays);

    private static MetricCounter? ParseCounter(MetricCount? item, DateOnly today)
    {
        if (item?.Name is null || item.Device is null || item.Count is < 1 or > MaxCount)
        {
            return null;
        }

        var bucket = item.Bucket ?? string.Empty;
        var isAllowed = _bucketsByName.TryGetValue(item.Name, out var buckets)
            && buckets.Contains(bucket)
            && _devices.Contains(item.Device);
        var isDay = DateOnly.TryParseExact(item.Day, DayFormat, CultureInfo.InvariantCulture, DateTimeStyles.None, out var day);
        if (!isAllowed || !isDay || day > today.AddDays(MaxDaysInFuture) || day < today.AddDays(-MaxDaysInPast))
        {
            return null;
        }

        return new MetricCounter { Day = day, Name = item.Name, Bucket = bucket, Device = item.Device, Count = item.Count };
    }
}
