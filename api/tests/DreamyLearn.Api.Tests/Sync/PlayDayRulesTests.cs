using DreamyLearn.Api.Features.Sync;

namespace DreamyLearn.Api.Tests.Sync;

public sealed class PlayDayRulesTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 18, 12, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData("2026-12-19")]
    [InlineData("2026-12-18")]
    [InlineData("2025-11-13")]
    public void KeepsPossibleDays(string date)
    {
        Assert.Equal(600, Assert.Single(PlayDayRules.ValidDays([new PlayDay(date, 600)], _now)).Value);
    }

    [Theory]
    [InlineData("2026-1-5")]
    [InlineData("")]
    [InlineData(null)]
    [InlineData("2026-12-20")]
    [InlineData("2025-11-12")]
    public void SkipsImpossibleDates(string? date)
    {
        Assert.Empty(PlayDayRules.ValidDays([new PlayDay(date, 600)], _now));
    }

    [Theory]
    [InlineData(-1, false)]
    [InlineData(0, true)]
    [InlineData(86400, true)]
    [InlineData(86401, false)]
    public void KeepsOnlyPossibleSeconds(int seconds, bool kept)
    {
        Assert.Equal(kept, PlayDayRules.ValidDays([new PlayDay("2026-12-18", seconds)], _now).Count == 1);
    }

    [Fact]
    public void ABadDayDoesNotRemoveTheGoodOnes()
    {
        var days = PlayDayRules.ValidDays([null, new PlayDay("2030-01-01", 60), new PlayDay("2026-12-17", 120)], _now);

        Assert.Equal([new KeyValuePair<DateOnly, int>(new DateOnly(2026, 12, 17), 120)], days);
    }

    [Fact]
    public void ADaySentTwiceCountsOnce()
    {
        var days = PlayDayRules.ValidDays([new PlayDay("2026-12-18", 300), new PlayDay("2026-12-18", 200)], _now);

        Assert.Equal(300, Assert.Single(days).Value);
    }

    [Fact]
    public void DayTotalAddsSourcesUpToOneDay()
    {
        Assert.Equal(900, PlayDayRules.DayTotal([600, 300]));
        Assert.Equal(86400, PlayDayRules.DayTotal([80000, 80000]));
    }

    [Fact]
    public void MergeNeverLowers()
    {
        Assert.Equal(600, PlayDayRules.Merge(600, 300));
        Assert.Equal(600, PlayDayRules.Merge(300, 600));
    }

    [Theory]
    [InlineData("2026-12-23", "2026-12-23")]
    [InlineData("2026-12-21", "2026-12-21")]
    [InlineData("2026-12-24", "2026-12-22")]
    [InlineData("tomorrow", "2026-12-22")]
    [InlineData(null, "2026-12-22")]
    public void LocalTodayTrustsOnlyAPossibleDate(string? deviceDate, string expected)
    {
        var now = new DateTimeOffset(2026, 12, 22, 20, 0, 0, TimeSpan.Zero);

        Assert.Equal(PlayDayRules.ParseDay(expected), PlayDayRules.LocalToday(deviceDate, now));
    }
}
