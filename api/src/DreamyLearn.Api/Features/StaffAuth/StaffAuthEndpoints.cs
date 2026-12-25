using System.Security.Claims;
using System.Security.Cryptography;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DreamyLearn.Api.Features.StaffAuth;

public static class StaffAuthEndpoints
{
    private const string RefreshCookieName = "dl_staff_refresh";
    private const string RefreshCookiePath = "/staff";
    private static readonly string[] _invalidCredentialsErrors = ["invalid_credentials"];

    // Verified against when the email is unknown so both login paths cost about one password hash.
    private static readonly string _dummyHash = new PasswordHasher<StaffUser>().HashPassword(
        ThrowAwayStaff(),
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)));

    public static IEndpointRouteBuilder MapStaffAuthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff").WithTags("Staff");

        group.MapPost("/login", Login)
            .WithName("StaffLogin")
            .AllowAnonymous()
            .RequireRateLimiting(StaffPolicies.StaffLoginRateLimit)
            .Produces<AuthResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);
        group.MapPost("/refresh", Refresh)
            .WithName("StaffRefresh")
            .AllowAnonymous()
            .RequireRateLimiting(RateLimiting.AuthPolicy)
            .Produces<AuthResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);
        group.MapPost("/logout", Logout)
            .WithName("StaffLogout")
            .AllowAnonymous()
            .RequireRateLimiting(RateLimiting.AuthPolicy)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);
        group.MapGet("/me", Me)
            .WithName("GetStaffMe")
            .RequireAuthorization(StaffPolicies.StudioAccount)
            .Produces<StaffMeResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        return endpoints;
    }

    private static async Task<IResult> Login(
        StaffLoginRequest request,
        DreamyLearnDbContext db,
        PasswordHasher<StaffUser> passwordHasher,
        TokenService tokenService,
        IOptions<AuthOptions> authOptions,
        SignInLimiter signInLimiter,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var errors = StaffAuthRequestValidator.ValidateLogin(request);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var email = AuthRequestValidator.NormalizeEmail(request.Email);
        var password = request.Password!;
        var now = DateTimeOffset.UtcNow;
        var cookie = httpContext.Request.Cookies[RefreshCookieName];
        var cookieHash = string.IsNullOrEmpty(cookie) ? null : tokenService.HashRefreshToken(cookie);
        var limitKey = await SignInLimiter.KeyAsync(db, AccountKind.Staff, email, cookieHash, now, cancellationToken);
        if (signInLimiter.WaitBeforeTry(limitKey, now) is { } wait)
        {
            return SignInLimiter.TooManyTries(httpContext.Response, wait);
        }

        var staff = await db.StaffUsers.FirstOrDefaultAsync(user => user.Email == email, cancellationToken);
        if (staff?.PasswordHash is null)
        {
            passwordHasher.VerifyHashedPassword(ThrowAwayStaff(), _dummyHash, password);
            return InvalidCredentials();
        }

        var verification = passwordHasher.VerifyHashedPassword(staff, staff.PasswordHash, password);
        if (verification == PasswordVerificationResult.Failed)
        {
            return InvalidCredentials();
        }

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            staff.PasswordHash = passwordHasher.HashPassword(staff, password);
        }

        signInLimiter.Succeeded(limitKey);
        // A new password may be saved while this one is checked: then this sign-in must not survive it.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var checkedRound = staff.SessionRound;
        await StaffAccountLock.TakeAsync(db, staff.Id, cancellationToken);
        if (await db.StaffUsers.CountAsync(user => user.Id == staff.Id && user.SessionRound == checkedRound, cancellationToken) == 0)
        {
            return InvalidCredentials();
        }

        var session = IssueSession(db, tokenService, authOptions.Value, httpContext.Response, staff, Guid.NewGuid(), now);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return TypedResults.Ok(session);
    }

    private static async Task<IResult> Refresh(
        DreamyLearnDbContext db,
        TokenService tokenService,
        IOptions<AuthOptions> authOptions,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var presentedToken = httpContext.Request.Cookies[RefreshCookieName];
        if (string.IsNullOrEmpty(presentedToken))
        {
            return InvalidCredentials();
        }

        return await RefreshRotation.RotateAsync(
            db,
            tokenService.HashRefreshToken(presentedToken),
            AccountKind.Staff,
            authOptions.Value.RefreshReuseGrace,
            async (stored, now) =>
            {
                // The role is read whenever a token is issued, and the session ends once the staff member is gone.
                var staff = await db.StaffUsers.FirstOrDefaultAsync(user => user.Id == stored.ParentId, cancellationToken);
                return staff is null
                    ? null
                    : IssueSession(db, tokenService, authOptions.Value, httpContext.Response, staff, stored.FamilyId, now);
            },
            cancellationToken);
    }

    private static async Task<IResult> Logout(
        DreamyLearnDbContext db,
        TokenService tokenService,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var presentedToken = httpContext.Request.Cookies[RefreshCookieName];
        if (!string.IsNullOrEmpty(presentedToken))
        {
            var hash = tokenService.HashRefreshToken(presentedToken);
            var stored = await db.RefreshTokens.FirstOrDefaultAsync(
                token => token.TokenHash == hash && token.AccountKind == AccountKind.Staff,
                cancellationToken);
            if (stored is not null)
            {
                await RefreshRotation.RevokeFamilyAsync(db, stored.FamilyId, DateTimeOffset.UtcNow, cancellationToken);
            }
        }

        httpContext.Response.Cookies.Delete(RefreshCookieName, RefreshCookieOptions(DateTimeOffset.UnixEpoch));
        return TypedResults.NoContent();
    }

    private static async Task<Ok<StaffMeResponse>> Me(ClaimsPrincipal user, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var staffId = user.GetStaffId();
        var staff = await db.StaffUsers.AsNoTracking().FirstAsync(person => person.Id == staffId, cancellationToken);
        return TypedResults.Ok(new StaffMeResponse(
            staff.Id,
            AccountClaims.ValueOf(staff.Role),
            staff.AccessState is { } state ? AccountClaims.ValueOf(state) : null,
            AiAccessCheck.AreasOf(staff.Role, staff.AccessState, staff.Areas),
            staff.Note,
            staff.AccessState == AccessState.Waiting ? staff.CheckWord : null));
    }

    private static AuthResponse IssueSession(
        DreamyLearnDbContext db,
        TokenService tokenService,
        AuthOptions options,
        HttpResponse response,
        StaffUser staff,
        Guid familyId,
        DateTimeOffset now)
    {
        var issued = tokenService.CreateRefreshToken();
        var expiresAt = now.AddDays(options.RefreshTokenDays);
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

        response.Cookies.Append(RefreshCookieName, issued.Token, RefreshCookieOptions(expiresAt));

        return new AuthResponse(
            tokenService.CreateAccessToken(staff.Id, now, AccountKind.Staff, staff.Role, staff.SessionRound),
            options.AccessTokenMinutes * 60);
    }

    private static CookieOptions RefreshCookieOptions(DateTimeOffset expires) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = RefreshCookiePath,
        Expires = expires,
    };

    private static ProblemHttpResult InvalidRequest(IReadOnlyList<string> errors) =>
        TypedResults.Problem(
            title: "Invalid request.",
            statusCode: StatusCodes.Status400BadRequest,
            extensions: new Dictionary<string, object?> { ["errors"] = errors });

    private static ProblemHttpResult InvalidCredentials() =>
        TypedResults.Problem(
            title: "Invalid credentials.",
            statusCode: StatusCodes.Status401Unauthorized,
            extensions: new Dictionary<string, object?> { ["errors"] = _invalidCredentialsErrors });

    private static StaffUser ThrowAwayStaff() => new()
    {
        Id = Guid.Empty,
        Email = string.Empty,
        PasswordHash = string.Empty,
        Role = StaffRole.Reviewer,
    };
}
