using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text.Encodings.Web;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;

namespace DreamyLearn.Api.Features.AiAccess;

// Signs a guest in with their key, for one call and at one address only.
public sealed class GuestKeyAuthentication(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder,
    DreamyLearnDbContext db,
    AiAccessCheck accessCheck,
    TimeProvider clock)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "GuestKey";
    public const string Address = "/mcp/guest";
    public const string KeyClaim = "guest_key";

    private const string BearerScheme = "Bearer";

    private static readonly TimeSpan _noteUseEvery = TimeSpan.FromMinutes(1);

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (Request.Path != Address
            || !AuthenticationHeaderValue.TryParse(Request.Headers.Authorization, out var header)
            || !string.Equals(header.Scheme, BearerScheme, StringComparison.OrdinalIgnoreCase))
        {
            return AuthenticateResult.NoResult();
        }

        var now = clock.GetUtcNow();
        var hash = GuestKeyRules.HashOf(header.Parameter);
        var key = hash is null
            ? null
            : await db.GuestKeys.AsNoTracking().FirstOrDefaultAsync(stored => stored.Hash == hash, Context.RequestAborted);
        // One answer for every reason, so nobody learns which keys once worked.
        if (key is null
            || !GuestKeyRules.IsUsable(key, now)
            || (await accessCheck.AreasOfAsync(key.StaffId, Context.RequestAborted)).Count == 0)
        {
            return AuthenticateResult.Fail("The key is not valid.");
        }

        await NoteUseAsync(key.Id, now);
        var identity = new ClaimsIdentity(
            [
                new Claim(JwtRegisteredClaimNames.Sub, key.StaffId.ToString()),
                new Claim(AccountClaims.Account, AccountClaims.ValueOf(AccountKind.Staff)),
                new Claim(AccountClaims.Role, AccountClaims.ValueOf(StaffRole.Guest)),
                new Claim(KeyClaim, key.Id.ToString()),
            ],
            SchemeName);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName));
    }

    private Task<int> NoteUseAsync(Guid keyId, DateTimeOffset now)
    {
        var limit = now - _noteUseEvery;
        return db.GuestKeys
            .Where(key => key.Id == keyId && (key.LastUsedAt == null || key.LastUsedAt < limit))
            .ExecuteUpdateAsync(setters => setters.SetProperty(key => key.LastUsedAt, (DateTimeOffset?)now), Context.RequestAborted);
    }
}
