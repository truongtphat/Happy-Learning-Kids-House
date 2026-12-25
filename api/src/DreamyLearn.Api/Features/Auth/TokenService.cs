using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data.Entities;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace DreamyLearn.Api.Features.Auth;

public sealed record IssuedRefreshToken(string Token, string Hash);

public sealed class TokenService
{
    private const int MinSigningKeyBytes = 32;
    private const int RefreshTokenBytes = 32;

    private readonly AuthOptions _options;
    private readonly SigningCredentials _signingCredentials;

    public TokenService(IOptions<AuthOptions> options)
    {
        _options = options.Value;
        var keyBytes = Encoding.UTF8.GetBytes(_options.SigningKey);
        if (keyBytes.Length < MinSigningKeyBytes)
        {
            throw new InvalidOperationException($"Jwt:SigningKey must be at least {MinSigningKeyBytes} bytes.");
        }

        _signingCredentials = new SigningCredentials(new SymmetricSecurityKey(keyBytes), SecurityAlgorithms.HmacSha256);
    }

    public string CreateAccessToken(
        Guid subjectId,
        DateTimeOffset now,
        AccountKind accountKind = AccountKind.Parent,
        StaffRole? role = null,
        int sessionRound = 0)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, subjectId.ToString()),
            new(AccountClaims.Account, AccountClaims.ValueOf(accountKind)),
        };
        if (role is { } staffRole)
        {
            claims.Add(new Claim(AccountClaims.Role, AccountClaims.ValueOf(staffRole)));
            claims.Add(new Claim(AccountClaims.SessionRound, sessionRound.ToString(CultureInfo.InvariantCulture)));
        }

        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            notBefore: now.UtcDateTime,
            expires: now.AddMinutes(_options.AccessTokenMinutes).UtcDateTime,
            signingCredentials: _signingCredentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public IssuedRefreshToken CreateRefreshToken()
    {
        var token = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(RefreshTokenBytes));
        return new IssuedRefreshToken(token, HashRefreshToken(token));
    }

    public string HashRefreshToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
