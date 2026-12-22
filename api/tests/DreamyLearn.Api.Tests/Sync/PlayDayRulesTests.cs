using DreamyLearn.Api.Features.Sync;

namespace DreamyLearn.Api.Tests.Sync;

public sealed class PlayDayRulesTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 18, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void AcceptsTodayAndYesterday()
    {
        Assert.Null(PlayDayRules.Validate(new PlayDay("2026-12-18", 600), _now));
        Assert.Null(PlayDayRules.Validate(new PlayDay("2026-12-17", 600), _now));
    }

    [Theory]
    [InlineData("2026-1-5")]
    [InlineData("")]
    [InlineData(null)]
    public void RejectsBadDateFormat(string? date)
    {
        Assert.Equal(PlayDayRules.InvalidPlayDay, PlayDayRules.Validate(new PlayDay(date, 600), _now));
    }

    [Fact]
    public void RejectsFarFutureAndTooOld()
    {
        Assert.Equal(PlayDayRules.InvalidPlayDay, PlayDayRules.Validate(new PlayDay("2026-12-20", 600), _now));
        Assert.Equal(PlayDayRules.InvalidPlayDay, PlayDayRules.Validate(new PlayDay("2025-11-12", 600), _now));
        Assert.Null(PlayDayRules.Validate(new PlayDay("2026-12-19", 600), _now));
        Assert.Null(PlayDayRules.Validate(new PlayDay("2025-11-13", 600), _now));
    }

    [Fact]
    public void RejectsOutOfRangeSeconds()
    {
        Assert.Equal(PlayDayRules.InvalidPlayDay, PlayDayRules.Validate(new PlayDay("2026-12-18", -1), _now));
        Assert.Equal(PlayDayRules.InvalidPlayDay, PlayDayRules.Validate(new PlayDay("2026-12-18", 86401), _now));
        Assert.Null(PlayDayRules.Validate(new PlayDay("2026-12-18", 0), _now));
        Assert.Null(PlayDayRules.Validate(new PlayDay("2026-12-18", 86400), _now));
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
