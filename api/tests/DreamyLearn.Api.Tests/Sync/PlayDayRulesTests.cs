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
        Assert.Equal(600, Assert.Single(PlayDayRules.ValidDays([new PlayDay(date, 600)], _now)).Value.Seconds);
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

        Assert.Equal([new KeyValuePair<DateOnly, DayPlay>(new DateOnly(2026, 12, 17), new DayPlay(120))], days);
    }

    [Fact]
    public void ADaySentTwiceCountsOnce()
    {
        var days = PlayDayRules.ValidDays([new PlayDay("2026-12-18", 300), new PlayDay("2026-12-18", 200)], _now);

        Assert.Equal(300, Assert.Single(days).Value.Seconds);
    }

    [Fact]
    public void DayTotalAddsSourcesUpToOneDay()
    {
        Assert.Equal(new DayPlay(900, 90, 3), PlayDayRules.DayTotal([new DayPlay(600, 60, 1), new DayPlay(300, 30, 2)]));
        Assert.Equal(new DayPlay(86400), PlayDayRules.DayTotal([new DayPlay(80000), new DayPlay(80000)]));
    }

    [Fact]
    public void MergeNeverLowers()
    {
        Assert.Equal(new DayPlay(600, 60, 3), PlayDayRules.Merge(new DayPlay(600, 20, 3), new DayPlay(300, 60, 1)));
    }

    [Theory]
    [InlineData(-5, -1, 0, 0)]
    [InlineData(601, 201, 600, 200)]
    [InlineData(600, 200, 600, 200)]
    public void AnImpossibleArtValueIsCutAndTheDayIsKept(int artSeconds, int drawings, int keptSeconds, int keptDrawings)
    {
        var days = PlayDayRules.ValidDays([new PlayDay("2026-12-18", 600, artSeconds, drawings)], _now);

        Assert.Equal(new DayPlay(600, keptSeconds, keptDrawings), Assert.Single(days).Value);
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
