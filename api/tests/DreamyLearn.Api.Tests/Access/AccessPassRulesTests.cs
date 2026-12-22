using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Access;

namespace DreamyLearn.Api.Tests.Access;

public sealed class AccessPassRulesTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 22, 9, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(-1, false)]
    [InlineData(0, false)]
    [InlineData(1, true)]
    [InlineData(366, true)]
    [InlineData(367, false)]
    public void EndMustBeInTheFutureAndWithinAYear(int days, bool valid) =>
        Assert.Equal(valid, AccessPassRules.IsValidEnd(_now.AddDays(days), _now));

    [Fact]
    public void CurrentIsTheLatestEndOfThoseNotEnded()
    {
        var opened = Pass(createdDays: -2, endsDays: 20);
        var shortRenewal = Pass(createdDays: -1, endsDays: 5, renewed: true);
        var replaced = Pass(createdDays: -9, endsDays: 90, endedDays: -2);

        Assert.Same(opened, AccessPassRules.Current([replaced, shortRenewal, opened]));
        Assert.Null(AccessPassRules.Current([replaced]));
    }

    [Fact]
    public void RenewalLastsAboutAWeekAndIsNotFromTheFuture()
    {
        Assert.True(AccessPassRules.IsValidRenewal(Renewal(createdDays: -3, endsDays: 4), _now));
        Assert.True(AccessPassRules.IsValidRenewal(Renewal(createdDays: -30, endsDays: -25), _now));
        Assert.False(AccessPassRules.IsValidRenewal(Renewal(createdDays: 0, endsDays: 9), _now));
        Assert.False(AccessPassRules.IsValidRenewal(Renewal(createdDays: 1, endsDays: 2), _now));
        Assert.False(AccessPassRules.IsValidRenewal(Renewal(createdDays: 0, endsDays: 0), _now));
    }

    [Fact]
    public void ALaterAdultDecisionOverrulesARenewal()
    {
        var renewal = Renewal(createdDays: -3, endsDays: 4);

        Assert.True(AccessPassRules.IsOverruled(renewal, [Pass(createdDays: -9, endsDays: 1, endedDays: -1)]));
        Assert.True(AccessPassRules.IsOverruled(renewal, [Pass(createdDays: -1, endsDays: 1)]));
        Assert.False(AccessPassRules.IsOverruled(renewal, [Pass(createdDays: -9, endsDays: -4)]));
        Assert.False(AccessPassRules.IsOverruled(renewal, [Pass(createdDays: -1, endsDays: 5, renewed: true)]));
    }

    private static DeviceRenewal Renewal(int createdDays, int endsDays) =>
        new(Guid.NewGuid(), _now.AddDays(createdDays), _now.AddDays(endsDays));

    private static AccessPass Pass(int createdDays, int endsDays, int? endedDays = null, bool renewed = false) => new()
    {
        Id = Guid.NewGuid(),
        ChildId = Guid.NewGuid(),
        CreatedAt = _now.AddDays(createdDays),
        EndsAt = _now.AddDays(endsDays),
        EndedAt = endedDays is { } days ? _now.AddDays(days) : null,
        RenewedOnDevice = renewed,
    };
}
