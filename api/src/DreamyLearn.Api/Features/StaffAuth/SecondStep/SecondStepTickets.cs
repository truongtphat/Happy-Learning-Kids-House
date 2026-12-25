using System.Security.Claims;
using System.Text;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

public sealed record SecondStepTicket(Guid StaffId, int SessionRound, string Next);

// What a person holds between password and code. Another audience than access tokens, so it opens nothing else.
public sealed class SecondStepTickets(IOptions<AuthOptions> options)
{
    private const string NextClaim = "next";

    private static readonly TimeSpan _lifetime = TimeSpan.FromMinutes(5);

    private readonly JsonWebTokenHandler _handler = new();
    private readonly SymmetricSecurityKey _key = new(Encoding.UTF8.GetBytes(options.Value.SigningKey));
    private readonly string _audience = $"{options.Value.Audience}/second-step";

    public string Create(StaffUser staff, string next, DateTimeOffset now) => _handler.CreateToken(new SecurityTokenDescriptor
    {
        Issuer = options.Value.Issuer,
        Audience = _audience,
        Subject = new ClaimsIdentity(
        [
            new Claim(JwtRegisteredClaimNames.Sub, staff.Id.ToString()),
            new Claim(AccountClaims.SessionRound, staff.SessionRound.ToString(System.Globalization.CultureInfo.InvariantCulture)),
            new Claim(NextClaim, next),
        ]),
        IssuedAt = now.UtcDateTime,
        NotBefore = now.UtcDateTime,
        Expires = (now + _lifetime).UtcDateTime,
        SigningCredentials = new SigningCredentials(_key, SecurityAlgorithms.HmacSha256),
    });

    public async Task<SecondStepTicket?> ReadAsync(string? ticket, string next)
    {
        var result = await _handler.ValidateTokenAsync(ticket ?? string.Empty, new TokenValidationParameters
        {
            ValidIssuer = options.Value.Issuer,
            ValidAudience = _audience,
            IssuerSigningKey = _key,
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
            ClockSkew = TimeSpan.Zero,
        });
        return result.IsValid
            && result.ClaimsIdentity.FindFirst(NextClaim)?.Value == next
            && Guid.TryParse(result.ClaimsIdentity.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var staffId)
            && int.TryParse(result.ClaimsIdentity.FindFirst(AccountClaims.SessionRound)?.Value, out var round)
                ? new SecondStepTicket(staffId, round, next)
                : null;
    }
}
