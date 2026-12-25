using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DreamyLearn.Api.Features.StaffAuth;

// The one place where sessions of staff begin and end.
public sealed class StaffSessions(DreamyLearnDbContext db, TokenService tokens, IOptions<AuthOptions> options)
{
    public const string RefreshCookieName = "dl_staff_refresh";

    private const string CookiePath = "/staff";

    // After password and second step. The caller saves.
    public AuthResponse Start(StaffUser staff, HttpResponse response, DateTimeOffset now)
    {
        if (staff.Role == StaffRole.Admin)
        {
            SecurityLog.Add(db, SecurityEvents.AdminSignedIn, now, staff.Id);
        }

        AddRefreshToken(staff, Guid.NewGuid(), response, now);
        return WithFreshPassword(staff, now);
    }

    // The next pair of tokens of a running session. The caller saves.
    public AuthResponse Continue(StaffUser staff, Guid familyId, HttpResponse response, DateTimeOffset now)
    {
        AddRefreshToken(staff, familyId, response, now);
        return Answer(tokens.CreateStaffAccessToken(staff, now, passwordAt: null));
    }

    public AuthResponse WithFreshPassword(StaffUser staff, DateTimeOffset now) =>
        Answer(tokens.CreateStaffAccessToken(staff, now, passwordAt: now));

    // Call it with AiAccessLock taken to end access, then the account locked (StaffAccountLock). The new round refuses access tokens that are already out.
    public async Task EndAllAsync(StaffUser staff, DateTimeOffset now, CancellationToken cancellationToken)
    {
        staff.SessionRound++;
        await db.SaveChangesAsync(cancellationToken);
        await db.KnownComputers.Where(computer => computer.StaffId == staff.Id).ExecuteDeleteAsync(cancellationToken);
        await AiConnections.EndAllOfAsync(db, staff.Id, cancellationToken);

        // A refresh that is running meanwhile may still add a token, so this repeats until none is left.
        int revoked;
        do
        {
            revoked = await db.RefreshTokens
                .Where(token => token.ParentId == staff.Id && token.AccountKind == AccountKind.Staff && token.RevokedAt == null)
                .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, (DateTimeOffset?)now), cancellationToken);
        }
        while (revoked > 0);
    }

    public static CookieOptions CookieOptions(DateTimeOffset expires) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = CookiePath,
        Expires = expires,
    };

    private AuthResponse Answer(string accessToken) => new(accessToken, options.Value.AccessTokenMinutes * 60);

    private void AddRefreshToken(StaffUser staff, Guid familyId, HttpResponse response, DateTimeOffset now)
    {
        var issued = tokens.CreateRefreshToken();
        var expiresAt = now.AddDays(options.Value.RefreshTokenDays);
        db.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            ParentId = staff.Id,
            AccountKind = AccountKind.Staff,
            FamilyId = familyId,
            TokenHash = issued.Hash,
            CreatedAt = now,
            ExpiresAt = expiresAt,
        });
        response.Cookies.Append(RefreshCookieName, issued.Token, CookieOptions(expiresAt));
    }
}
