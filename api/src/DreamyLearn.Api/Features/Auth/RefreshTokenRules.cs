using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Auth;

public enum RefreshTokenState
{
    Valid,
    Expired,
    Reused,
    Revoked,
}

public static class RefreshTokenRules
{
    public static RefreshTokenState Evaluate(RefreshToken token, DateTimeOffset now)
    {
        if (token.RevokedAt is not null)
        {
            return RefreshTokenState.Revoked;
        }

        if (token.UsedAt is not null)
        {
            return RefreshTokenState.Reused;
        }

        return now >= token.ExpiresAt ? RefreshTokenState.Expired : RefreshTokenState.Valid;
    }
}
