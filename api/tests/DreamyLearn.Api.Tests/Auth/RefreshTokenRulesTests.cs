using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;

namespace DreamyLearn.Api.Tests.Auth;

public sealed class RefreshTokenRulesTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 17, 10, 0, 0, TimeSpan.Zero);

    [Fact]
    public void ValidWhenFreshAndUnused()
    {
        var token = CreateToken(expiresAt: _now.AddDays(30));

        Assert.Equal(RefreshTokenState.Valid, RefreshTokenRules.Evaluate(token, _now));
    }

    [Fact]
    public void ExpiredAfterExpiry()
    {
        var token = CreateToken(expiresAt: _now.AddMinutes(-1));

        Assert.Equal(RefreshTokenState.Expired, RefreshTokenRules.Evaluate(token, _now));
    }

    [Fact]
    public void UsedTokenIsReused()
    {
        var token = CreateToken(expiresAt: _now.AddDays(30));
        token.UsedAt = _now.AddMinutes(-1);

        Assert.Equal(RefreshTokenState.Reused, RefreshTokenRules.Evaluate(token, _now));
    }

    [Fact]
    public void RevokedWinsOverEverything()
    {
        var token = CreateToken(expiresAt: _now.AddMinutes(-1));
        token.UsedAt = _now.AddMinutes(-2);
        token.RevokedAt = _now.AddMinutes(-3);

        Assert.Equal(RefreshTokenState.Revoked, RefreshTokenRules.Evaluate(token, _now));
    }

    private static RefreshToken CreateToken(DateTimeOffset expiresAt) => new()
    {
        Id = Guid.NewGuid(),
        ParentId = Guid.NewGuid(),
        FamilyId = Guid.NewGuid(),
        TokenHash = "hash",
        CreatedAt = _now.AddDays(-1),
        ExpiresAt = expiresAt,
    };
}
