using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using DreamyLearn.Api.Features.Auth;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace DreamyLearn.Api.Tests.Auth;

public sealed class TokenServiceTests
{
    private static readonly string _signingKey = new('a', 32);
    private static readonly string _otherSigningKey = new('b', 32);

    [Fact]
    public void AccessTokenCarriesSubjectAndExpiry()
    {
        var service = CreateService(_signingKey);
        var parentId = Guid.NewGuid();
        var now = new DateTimeOffset(2026, 12, 17, 10, 0, 0, TimeSpan.Zero);

        var token = new JwtSecurityTokenHandler().ReadJwtToken(service.CreateAccessToken(parentId, now));

        Assert.Equal(parentId.ToString(), token.Subject);
        Assert.Equal(now.AddMinutes(15).UtcDateTime, token.ValidTo);
    }

    [Fact]
    public void AccessTokenValidatesWithTheSigningKey()
    {
        var service = CreateService(_signingKey);
        var token = service.CreateAccessToken(Guid.NewGuid(), DateTimeOffset.UtcNow);
        var handler = new JwtSecurityTokenHandler();

        var validKeyParameters = SignatureOnlyParameters(_signingKey);
        var validated = handler.ValidateToken(token, validKeyParameters, out _);
        Assert.NotNull(validated);

        var otherKeyParameters = SignatureOnlyParameters(_otherSigningKey);
        Assert.ThrowsAny<SecurityTokenSignatureKeyNotFoundException>(() => handler.ValidateToken(token, otherKeyParameters, out _));
    }

    [Fact]
    public void ShortSigningKeyIsRejected()
    {
        Assert.Throws<InvalidOperationException>(() => CreateService("0123456789abcdef"));
    }

    [Fact]
    public void RefreshTokensAreRandomAndHashed()
    {
        var service = CreateService(_signingKey);

        var first = service.CreateRefreshToken();
        var second = service.CreateRefreshToken();

        Assert.NotEqual(first.Token, second.Token);
        Assert.Equal(64, first.Hash.Length);
        Assert.Equal(first.Hash, service.HashRefreshToken(first.Token));
        Assert.DoesNotContain(first.Token, first.Hash);
    }

    private static TokenService CreateService(string signingKey) =>
        new(Options.Create(new AuthOptions { SigningKey = signingKey }));

    private static TokenValidationParameters SignatureOnlyParameters(string signingKey) => new()
    {
        ValidateIssuer = false,
        ValidateAudience = false,
        ValidateLifetime = false,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey)),
    };
}
