using DreamyLearn.Api.Features.Summary;
using DreamyLearn.Api.Features.Sync;

namespace DreamyLearn.Api.Tests.Summary;

public sealed class SummaryBuilderTests
{
    private static readonly DateOnly _today = new(2026, 12, 18);

    [Fact]
    public void PlayDaysAlwaysFourWeeksOldestFirst()
    {
        var playDays = SummaryBuilder.PlayDays([], _today);

        Assert.Equal(28, playDays.Count);
        Assert.Equal("2026-11-21", playDays[0].Date);
        Assert.Equal("2026-12-18", playDays[^1].Date);
    }

    [Fact]
    public void PlayDaysFillZeros()
    {
        var playDays = SummaryBuilder.PlayDays([(new DateOnly(2026, 12, 15), new DayPlay(240))], _today);

        Assert.Equal(0, playDays.Single(day => day.Date == "2026-12-14").Seconds);
        Assert.Equal(240, playDays.Single(day => day.Date == "2026-12-15").Seconds);
    }

    [Fact]
    public void PlayDaysAddUpTheDevicesOfADay()
    {
        var day = new DateOnly(2026, 12, 15);

        var playDays = SummaryBuilder.PlayDays([(day, new DayPlay(240)), (day, new DayPlay(600))], _today);

        Assert.Equal(840, playDays.Single(entry => entry.Date == "2026-12-15").Seconds);
    }

    [Fact]
    public void PlayDaysIgnoresRowsOutsideTheWindow()
    {
        var playDays = SummaryBuilder.PlayDays([(new DateOnly(2026, 11, 20), new DayPlay(600))], _today);

        Assert.All(playDays, day => Assert.Equal(0, day.Seconds));
    }
}
