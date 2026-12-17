using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;

namespace DreamyLearn.Api.Features.Auth;

public static class ClaimsPrincipalExtensions
{
    public static Guid GetParentId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        return Guid.TryParse(value, out var parentId)
            ? parentId
            : throw new UnauthorizedAccessException("The access token has no parent id.");
    }
}
