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

    public string CreateAccessToken(Guid parentId, DateTimeOffset now) => Create(AccountKind.Parent, parentId, now);

    // `passwordAt`: when the password was typed; null when the session was only renewed.
    public string CreateStaffAccessToken(StaffUser staff, DateTimeOffset now, DateTimeOffset? passwordAt)
    {
        List<Claim> claims =
        [
            new(AccountClaims.Role, AccountClaims.ValueOf(staff.Role)),
            new(AccountClaims.SessionRound, staff.SessionRound.ToString(CultureInfo.InvariantCulture)),
        ];
        if (passwordAt is { } typedAt)
        {
            claims.Add(new Claim(AccountClaims.PasswordAt, typedAt.ToUnixTimeSeconds().ToString(CultureInfo.InvariantCulture)));
        }

        return Create(AccountKind.Staff, staff.Id, now, claims);
    }

    public IssuedRefreshToken CreateRefreshToken()
    {
        var token = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(RefreshTokenBytes));
        return new IssuedRefreshToken(token, HashRefreshToken(token));
    }

    public string HashRefreshToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    private string Create(AccountKind accountKind, Guid subjectId, DateTimeOffset now, IReadOnlyList<Claim>? more = null)
    {
        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims:
            [
                new(JwtRegisteredClaimNames.Sub, subjectId.ToString()),
                new(AccountClaims.Account, AccountClaims.ValueOf(accountKind)),
                .. more ?? [],
            ],
            notBefore: now.UtcDateTime,
            expires: now.AddMinutes(_options.AccessTokenMinutes).UtcDateTime,
            signingCredentials: _signingCredentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
