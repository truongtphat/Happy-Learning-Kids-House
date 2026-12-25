using System.Globalization;
using System.Security.Claims;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Http.HttpResults;

namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

// Sensitive steps want the password of the last minutes: an open Studio on an unattended computer is not enough.
public static class FreshPassword
{
    public const string PasswordNeeded = "password_needed";

    private static readonly TimeSpan _validFor = TimeSpan.FromMinutes(10);

    public static bool IsFresh(ClaimsPrincipal user, DateTimeOffset now) =>
        long.TryParse(user.FindFirst(AccountClaims.PasswordAt)?.Value, NumberStyles.None, CultureInfo.InvariantCulture, out var seconds)
        && now.ToUnixTimeSeconds() - seconds < (long)_validFor.TotalSeconds;

    public static ProblemHttpResult Problem() =>
        ApiProblem.Create(StatusCodes.Status403Forbidden, "Enter your password again.", PasswordNeeded);

    public static RouteHandlerBuilder RequireFreshPassword(this RouteHandlerBuilder endpoint) =>
        endpoint
            .AddEndpointFilter(async (context, next) =>
            {
                var clock = context.HttpContext.RequestServices.GetRequiredService<TimeProvider>();
                return IsFresh(context.HttpContext.User, clock.GetUtcNow()) ? await next(context) : Problem();
            })
            .ProducesProblem(StatusCodes.Status403Forbidden);
}
