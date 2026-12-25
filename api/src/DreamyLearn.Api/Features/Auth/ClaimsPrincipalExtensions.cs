using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Auth;

public static class AccountClaims
{
    public const string Account = "account";
    public const string Role = "role";
    public const string AccessState = "access_state";
    public const string SessionRound = "session_round";
    public const string PasswordAt = "password_at";

    public static string ValueOf(AccountKind kind) => kind.ToString().ToLowerInvariant();

    public static string ValueOf(StaffRole role) => role.ToString().ToLowerInvariant();

    public static string ValueOf(AccessState state) => state.ToString().ToLowerInvariant();
}

public static class ClaimsPrincipalExtensions
{
    public static Guid GetParentId(this ClaimsPrincipal principal) =>
        GetSubjectId(principal, AccountKind.Parent, "The access token has no parent id.");

    public static Guid? FindParentId(this ClaimsPrincipal principal) =>
        principal.FindFirst(AccountClaims.Account)?.Value == AccountClaims.ValueOf(AccountKind.Parent) ? principal.GetParentId() : null;

    public static Guid GetStaffId(this ClaimsPrincipal principal) =>
        GetSubjectId(principal, AccountKind.Staff, "The access token has no staff id.");

    public static StaffRole? FindStaffRole(this ClaimsPrincipal principal)
    {
        // The JWT handler maps "role" to ClaimTypes.Role on the way in.
        var value = principal.FindFirst(ClaimTypes.Role)?.Value ?? principal.FindFirst(AccountClaims.Role)?.Value;
        return Enum.TryParse<StaffRole>(value, ignoreCase: true, out var role) && Enum.IsDefined(role) ? role : null;
    }

    public static AccessState? FindAccessState(this ClaimsPrincipal principal) =>
        Enum.TryParse<AccessState>(principal.FindFirst(AccountClaims.AccessState)?.Value, ignoreCase: true, out var state)
        && Enum.IsDefined(state) ? state : null;

    // Tokens made before rounds existed belong to the first one.
    public static bool IsOfSessionRound(this ClaimsPrincipal principal, int round) =>
        (principal.FindFirst(AccountClaims.SessionRound)?.Value ?? "0") == round.ToString(CultureInfo.InvariantCulture);

    public static StaffRole GetStaffRole(this ClaimsPrincipal principal) =>
        principal.FindStaffRole() ?? throw new UnauthorizedAccessException("The access token has no staff role.");

    public static void ReplaceStaffRole(this ClaimsPrincipal principal, StaffRole role, AccessState? state = null)
    {
        foreach (var identity in principal.Identities)
        {
            foreach (var claim in identity.FindAll(claim => claim.Type is ClaimTypes.Role or AccountClaims.Role or AccountClaims.AccessState).ToList())
            {
                identity.RemoveClaim(claim);
            }
        }

        var current = principal.Identities.First();
        current.AddClaim(new Claim(AccountClaims.Role, AccountClaims.ValueOf(role)));
        if (state is { } accessState)
        {
            current.AddClaim(new Claim(AccountClaims.AccessState, AccountClaims.ValueOf(accessState)));
        }
    }

    private static Guid GetSubjectId(ClaimsPrincipal principal, AccountKind kind, string missingSubjectMessage)
    {
        if (principal.FindFirst(AccountClaims.Account)?.Value != AccountClaims.ValueOf(kind))
        {
            throw new UnauthorizedAccessException($"The access token is not a {AccountClaims.ValueOf(kind)} token.");
        }

        var value = principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        return Guid.TryParse(value, out var subjectId)
            ? subjectId
            : throw new UnauthorizedAccessException(missingSubjectMessage);
    }
}
