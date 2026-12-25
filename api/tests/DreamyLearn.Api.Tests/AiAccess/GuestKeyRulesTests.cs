using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;

namespace DreamyLearn.Api.Tests.AiAccess;

public sealed class GuestKeyRulesTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 25, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void EveryKeyIsNewAndOnlyItsHashIsKept()
    {
        var keys = Enumerable.Range(0, 100).Select(_ => GuestKeyRules.Create()).ToList();

        Assert.Equal(keys.Count, keys.Distinct(StringComparer.Ordinal).Count());
        Assert.All(keys, key => Assert.Matches(@"\Adlk_[A-Za-z0-9_-]{43}\z", key));
        var hash = GuestKeyRules.HashOf(keys[0]);
        Assert.Equal(hash, GuestKeyRules.HashOf(keys[0]));
        Assert.Matches(@"\A[0-9A-F]{64}\z", hash);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("dlk_")]
    [InlineData("dlk_short")]
    [InlineData("xxx_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")]
    public void AnythingElseIsNoKey(string? presented) => Assert.Null(GuestKeyRules.HashOf(presented));

    [Theory]
    [InlineData(7, true)]
    [InlineData(30, true)]
    [InlineData(90, true)]
    [InlineData(0, false)]
    [InlineData(-7, false)]
    [InlineData(365, false)]
    public void AKeyAlwaysEnds(int days, bool isValid) => Assert.Equal(isValid, GuestKeyRules.IsValidDuration(days));

    [Fact]
    public void AnExpiredOrEndedKeyIsNotUsable()
    {
        Assert.True(GuestKeyRules.IsUsable(KeyUntil(_now.AddSeconds(1)), _now));
        Assert.False(GuestKeyRules.IsUsable(KeyUntil(_now), _now));
        Assert.False(GuestKeyRules.IsUsable(KeyUntil(_now.AddDays(7), endedAt: _now.AddDays(-1)), _now));
    }

    private static GuestKey KeyUntil(DateTimeOffset expiresAt, DateTimeOffset? endedAt = null) => new()
    {
        Id = Guid.NewGuid(),
        StaffId = Guid.NewGuid(),
        Hash = "hash",
        CreatedAt = _now.AddDays(-2),
        ExpiresAt = expiresAt,
        EndedAt = endedAt,
    };
}
