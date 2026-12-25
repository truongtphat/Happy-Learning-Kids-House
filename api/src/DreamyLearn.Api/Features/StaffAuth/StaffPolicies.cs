using System.Threading.RateLimiting;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

namespace DreamyLearn.Api.Features.StaffAuth;

public static class StaffPolicies
{
    public const string ParentOnly = "ParentOnly";
    // Everybody who can sign in at the Studio, also while waiting: enough to see one's own state, nothing else.
    public const string StudioAccount = "StudioAccount";
    public const string Contributor = "Contributor";
    // Lists where an admin sees everything and everybody else only their own.
    public const string OwnWork = "OwnWork";
    public const string StaffOnly = "StaffOnly";
    public const string StaffAdmin = "StaffAdmin";
    public const string StaffAuthor = "StaffAuthor";
    public const string StaffReviewer = "StaffReviewer";
    public const string StaffLoginRateLimit = "staff-login";

    private const int StaffLoginPermitsPerMinute = 5;

    public static bool Allows(StaffRole role, string policy, AccessState? state = null) => policy switch
    {
        // Named one by one, so a new role gets nothing until someone decides it.
        StudioAccount => role is StaffRole.Admin or StaffRole.Author or StaffRole.Reviewer or StaffRole.Contributor,
        Contributor => role == StaffRole.Contributor && state == AccessState.Approved,
        OwnWork => Allows(role, StaffOnly, state) || Allows(role, Contributor, state),
        StaffOnly => role is StaffRole.Admin or StaffRole.Author or StaffRole.Reviewer,
        StaffAdmin => role == StaffRole.Admin,
        StaffAuthor => role is StaffRole.Admin or StaffRole.Author,
        StaffReviewer => role is StaffRole.Admin or StaffRole.Reviewer,
        _ => false,
    };

    // The default and fallback policies are "a parent", so a staff token cannot reach any endpoint that only says RequireAuthorization().
    public static void Configure(AuthorizationOptions options)
    {
        var parentOnly = new AuthorizationPolicyBuilder()
            .RequireAuthenticatedUser()
            .RequireClaim(AccountClaims.Account, AccountClaims.ValueOf(AccountKind.Parent))
            .Build();

        options.DefaultPolicy = parentOnly;
        options.FallbackPolicy = parentOnly;
        options.AddPolicy(ParentOnly, parentOnly);
        options.AddPolicy(StudioAccount, StaffPolicy(StudioAccount));
        options.AddPolicy(Contributor, StaffPolicy(Contributor));
        options.AddPolicy(OwnWork, StaffPolicy(OwnWork));
        options.AddPolicy(StaffOnly, StaffPolicy(StaffOnly));
        options.AddPolicy(StaffAdmin, StaffPolicy(StaffAdmin));
        options.AddPolicy(StaffAuthor, StaffPolicy(StaffAuthor));
        options.AddPolicy(StaffReviewer, StaffPolicy(StaffReviewer));
    }

    public static IServiceCollection AddStaffLoginRateLimit(this IServiceCollection services) =>
        services.Configure<RateLimiterOptions>(options => options.AddPolicy<string>(StaffLoginRateLimit, context =>
            RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = StaffLoginPermitsPerMinute,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                })));

    private static AuthorizationPolicy StaffPolicy(string policy) => new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .RequireClaim(AccountClaims.Account, AccountClaims.ValueOf(AccountKind.Staff))
        .RequireAssertion(context => context.User.FindStaffRole() is { } role && Allows(role, policy, context.User.FindAccessState()))
        .Build();
}
