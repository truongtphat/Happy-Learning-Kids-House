using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Auth;

public enum RefreshTokenState
{
    Valid,
    Expired,
    Superseded,
    Reused,
    Revoked,
}

public static class RefreshTokenRules
{
    public static RefreshTokenState Evaluate(RefreshToken token, DateTimeOffset now, TimeSpan reuseGrace = default)
    {
        if (token.RevokedAt is not null)
        {
            return RefreshTokenState.Revoked;
        }

        if (token.UsedAt is { } usedAt)
        {
            return now - usedAt < reuseGrace ? RefreshTokenState.Superseded : RefreshTokenState.Reused;
        }

        return now >= token.ExpiresAt ? RefreshTokenState.Expired : RefreshTokenState.Valid;
    }
}
