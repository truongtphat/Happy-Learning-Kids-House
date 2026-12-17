using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DreamyLearn.Api.Features.Auth;

public static class AuthEndpoints
{
    private const string RefreshCookieName = "dl_refresh";
    private const string RefreshCookiePath = "/auth";

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/auth").AllowAnonymous();

        group.MapPost("/register", Register).WithName("Register");
        group.MapPost("/login", Login).WithName("Login");
        group.MapPost("/refresh", Refresh).WithName("Refresh");
        group.MapPost("/logout", Logout).WithName("Logout");

        return endpoints;
    }

    private static async Task<IResult> Register(
        RegisterRequest request,
        DreamyLearnDbContext db,
        PasswordHasher<ParentAccount> passwordHasher,
        TokenService tokenService,
        IOptions<AuthOptions> authOptions,
        HttpResponse response,
        CancellationToken cancellationToken)
    {
        var errors = AuthRequestValidator.ValidateRegistration(request);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var email = AuthRequestValidator.NormalizeEmail(request.Email);
        if (await db.ParentAccounts.AnyAsync(parent => parent.Email == email, cancellationToken))
        {
            return AuthProblem(StatusCodes.Status409Conflict, "Email already registered.", "email_taken");
        }

        var now = DateTimeOffset.UtcNow;
        var parent = new ParentAccount
        {
            Id = Guid.NewGuid(),
            Email = email,
            PasswordHash = string.Empty,
            UiLocale = request.UiLocale!,
            ConsentAt = now,
            CreatedAt = now,
        };
        parent.PasswordHash = passwordHasher.HashPassword(parent, request.Password!);
        db.ParentAccounts.Add(parent);

        var session = IssueSession(db, tokenService, authOptions.Value, response, parent.Id, Guid.NewGuid(), now);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Json(session, statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> Login(
        LoginRequest request,
        DreamyLearnDbContext db,
        PasswordHasher<ParentAccount> passwordHasher,
        TokenService tokenService,
        IOptions<AuthOptions> authOptions,
        HttpResponse response,
        CancellationToken cancellationToken)
    {
        var errors = AuthRequestValidator.ValidateLogin(request);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var email = AuthRequestValidator.NormalizeEmail(request.Email);
        var parent = await db.ParentAccounts.FirstOrDefaultAsync(account => account.Email == email, cancellationToken);
        if (parent is null)
        {
            return InvalidCredentials();
        }

        var verification = passwordHasher.VerifyHashedPassword(parent, parent.PasswordHash, request.Password!);
        if (verification == PasswordVerificationResult.Failed)
        {
            return InvalidCredentials();
        }

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            parent.PasswordHash = passwordHasher.HashPassword(parent, request.Password!);
        }

        var now = DateTimeOffset.UtcNow;
        var session = IssueSession(db, tokenService, authOptions.Value, response, parent.Id, Guid.NewGuid(), now);
        await db.SaveChangesAsync(cancellationToken);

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

        var hash = tokenService.HashRefreshToken(presentedToken);
        var stored = await db.RefreshTokens.FirstOrDefaultAsync(token => token.TokenHash == hash, cancellationToken);
        if (stored is null)
        {
            return InvalidCredentials();
        }

        var now = DateTimeOffset.UtcNow;
        switch (RefreshTokenRules.Evaluate(stored, now))
        {
            case RefreshTokenState.Valid:
                stored.UsedAt = now;
                var session = IssueSession(db, tokenService, authOptions.Value, httpContext.Response, stored.ParentId, stored.FamilyId, now);
                await db.SaveChangesAsync(cancellationToken);
                return TypedResults.Ok(session);

            case RefreshTokenState.Reused:
                // A reused token means it was copied: revoke the whole family.
                await RevokeFamilyAsync(db, stored.FamilyId, now, cancellationToken);
                return InvalidCredentials();

            default:
                return InvalidCredentials();
        }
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
            var stored = await db.RefreshTokens.FirstOrDefaultAsync(token => token.TokenHash == hash, cancellationToken);
            if (stored is not null)
            {
                await RevokeFamilyAsync(db, stored.FamilyId, DateTimeOffset.UtcNow, cancellationToken);
            }
        }

        httpContext.Response.Cookies.Delete(RefreshCookieName, RefreshCookieOptions(DateTimeOffset.UnixEpoch));
        return TypedResults.NoContent();
    }

    private static AuthResponse IssueSession(
        DreamyLearnDbContext db,
        TokenService tokenService,
        AuthOptions options,
        HttpResponse response,
        Guid parentId,
        Guid familyId,
        DateTimeOffset now)
    {
        var issued = tokenService.CreateRefreshToken();
        var expiresAt = now.AddDays(options.RefreshTokenDays);
        db.RefreshTokens.Add(new RefreshToken
        {
            Id = Guid.NewGuid(),
            ParentId = parentId,
            FamilyId = familyId,
            TokenHash = issued.Hash,
            CreatedAt = now,
            ExpiresAt = expiresAt,
        });

        response.Cookies.Append(RefreshCookieName, issued.Token, RefreshCookieOptions(expiresAt));

        return new AuthResponse(
            tokenService.CreateAccessToken(parentId, now),
            options.AccessTokenMinutes * 60);
    }

    private static Task<int> RevokeFamilyAsync(
        DreamyLearnDbContext db,
        Guid familyId,
        DateTimeOffset now,
        CancellationToken cancellationToken) =>
        db.RefreshTokens
            .Where(token => token.FamilyId == familyId && token.RevokedAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(token => token.RevokedAt, (DateTimeOffset?)now), cancellationToken);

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
        AuthProblem(StatusCodes.Status401Unauthorized, "Invalid credentials.", "invalid_credentials");

    private static ProblemHttpResult AuthProblem(int statusCode, string title, string errorCode) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = new[] { errorCode } });
}
