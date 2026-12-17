using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Threading.RateLimiting;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using Microsoft.AspNetCore.RateLimiting;

namespace DreamyLearn.Api.Features.Drafting;

public static class DraftingRateLimit
{
    public const string PolicyName = "drafting";

    private const int PermitsPerHour = 10;
    private const string UnknownClientKey = "unknown";

    public static IServiceCollection AddDraftingRateLimit(this IServiceCollection services) =>
        services.Configure<RateLimiterOptions>(options => options.AddPolicy<string>(PolicyName, context =>
            RateLimitPartition.GetFixedWindowLimiter(PartitionKey(context), _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = PermitsPerHour,
                Window = TimeSpan.FromHours(1),
                QueueLimit = 0,
            })));

    // Runs before authorization, so a signed-in staff id is used when present and the client IP otherwise.
    private static string PartitionKey(HttpContext context)
    {
        var user = context.User;
        var isStaff = user.FindFirst(AccountClaims.Account)?.Value == AccountClaims.ValueOf(AccountKind.Staff);
        var staffId = user.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? user.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        return isStaff && staffId is not null
            ? staffId
            : context.Connection.RemoteIpAddress?.ToString() ?? UnknownClientKey;
    }
}
