using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Threading.RateLimiting;
using DreamyLearn.Api.Features.Auth;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Configuration;

namespace DreamyLearn.Api.Features.Hardening;

public static class RateLimiting
{
    public const string AuthPolicy = "auth";
    public const string PasswordPolicy = "password";
    public const string PinPolicy = "pin";
    public const string MetricsPolicy = "metrics";

    private const string GlobalPermitsSetting = "RateLimiting:GlobalPermitPerMinute";
    private const int GlobalPermitsPerMinute = 300;
    private const string AuthPermitsSetting = "RateLimiting:AuthPermitPerMinute";
    private const int AuthPermitsPerMinute = 10;
    private const int PinPermitsPerMinute = 5;
    private const int MetricsPermitsPerMinute = 10;
    private const int RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    private const string UnknownClientKey = "unknown";

    public static IServiceCollection AddApiRateLimiting(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = RejectionStatusCode;
            options.OnRejected = (context, cancellationToken) =>
            {
                var response = context.HttpContext.Response;
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    response.Headers["Retry-After"] = Math.Ceiling(retryAfter.TotalSeconds).ToString(CultureInfo.InvariantCulture);
                }

                return ValueTask.CompletedTask;
            };

            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
                FixedWindow(ClientIpKey(context), ConfiguredPermits(context, GlobalPermitsSetting, GlobalPermitsPerMinute)));

            options.AddPolicy<string>(AuthPolicy, context => FixedWindow(ClientIpKey(context), ConfiguredPermits(context, AuthPermitsSetting, AuthPermitsPerMinute)));
            // The caller is signed in, so tries count per account: families behind one address do not share them.
            options.AddPolicy<string>(PasswordPolicy, context => FixedWindow(AccountKey(context), ConfiguredPermits(context, AuthPermitsSetting, AuthPermitsPerMinute)));
            options.AddPolicy<string>(PinPolicy, context => FixedWindow(PinKey(context), PinPermitsPerMinute));
            options.AddPolicy<string>(MetricsPolicy, context => FixedWindow(ClientIpKey(context), MetricsPermitsPerMinute));
        });

    public static string PinKey(Guid parentId, Guid childId) => $"{parentId}:{childId}";

    private static RateLimitPartition<string> FixedWindow(string partitionKey, int permitLimit) =>
        RateLimitPartition.GetFixedWindowLimiter(partitionKey, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = permitLimit,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
        });

    private static int ConfiguredPermits(HttpContext context, string setting, int defaultPermits) =>
        context.RequestServices.GetRequiredService<IConfiguration>().GetValue(setting, defaultPermits);

    private static string ClientIpKey(HttpContext context) =>
        context.Connection.RemoteIpAddress?.ToString() ?? UnknownClientKey;

    private static string AccountKey(HttpContext context) =>
        context.User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
        ?? context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
        ?? ClientIpKey(context);

    // The limiter runs after UseAuthentication, so the parent id is known for signed-in callers; anonymous calls share the Guid.Empty parent.
    private static string PinKey(HttpContext context)
    {
        var parentId = context.User.Identity?.IsAuthenticated == true ? context.User.GetParentId() : Guid.Empty;
        var childId = context.Request.RouteValues["id"]?.ToString();
        return PinKey(parentId, Guid.TryParse(childId, out var parsedChildId) ? parsedChildId : Guid.Empty);
    }
}
