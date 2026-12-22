using DreamyLearn.Api.Features.Metrics;

namespace DreamyLearn.Api.Tests.Metrics;

public sealed class MetricRulesTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 22, 10, 0, 0, TimeSpan.Zero);
    private static readonly MetricCount _valid = new("lesson_start", null, "phone", "2026-12-22", 1);

    [Theory]
    [InlineData("session_start", null)]
    [InlineData("lesson_complete", "")]
    [InlineData("activity_retry", "drag-match")]
    [InlineData("load_time", "<1s")]
    public void AcceptsAllowedCounters(string name, string? bucket) =>
        Assert.NotNull(Parse(_valid with { Name = name, Bucket = bucket }));

    [Theory]
    [InlineData("page_view", null, "phone")]
    [InlineData("lesson_start", "lang-letters-01", "phone")]
    [InlineData("activity_retry", null, "phone")]
    [InlineData("load_time", "2s", "phone")]
    [InlineData("lesson_start", null, "iPhone 17")]
    [InlineData(null, null, "phone")]
    [InlineData("lesson_start", null, null)]
    public void RejectsAnythingOutsideTheAllowLists(string? name, string? bucket, string? device) =>
        Assert.Null(Parse(_valid with { Name = name!, Bucket = bucket, Device = device! }));

    [Theory]
    [InlineData("2026-12-23", true)]
    [InlineData("2026-12-15", true)]
    [InlineData("2026-12-24", false)]
    [InlineData("2026-12-14", false)]
    [InlineData("22/12/2026", false)]
    [InlineData(null, false)]
    public void AcceptsOnlyRecentDays(string? day, bool accepted) =>
        Assert.Equal(accepted, Parse(_valid with { Day = day! }) is not null);

    [Theory]
    [InlineData(0, false)]
    [InlineData(500, true)]
    [InlineData(501, false)]
    public void LimitsTheCount(int count, bool accepted) =>
        Assert.Equal(accepted, Parse(_valid with { Count = count }) is not null);

    [Fact]
    public void LimitsTheNumberOfCounters()
    {
        Assert.Null(MetricRules.Parse(new MetricsRequest(null), _now));
        Assert.Null(Parse());
        Assert.NotNull(Parse(Enumerable.Repeat(_valid, 20).ToArray()));
        Assert.Null(Parse(Enumerable.Repeat(_valid, 21).ToArray()));
        Assert.Null(Parse(_valid, null!));
    }

    [Fact]
    public void AddsUpRepeatedCounters()
    {
        var counter = Assert.Single(Parse(_valid with { Count = 2 }, _valid with { Count = 3, Bucket = "" })!);

        Assert.Equal(5, counter.Count);
    }

    private static IReadOnlyList<DreamyLearn.Api.Data.Entities.MetricCounter>? Parse(params MetricCount[] counters) =>
        MetricRules.Parse(new MetricsRequest(counters), _now);
}
