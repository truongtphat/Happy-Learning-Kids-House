using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using OpenIddict.Abstractions;
using OpenIddict.Server.AspNetCore;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace DreamyLearn.Api.Features.AiSignIn;

// The two addresses an AI tool uses. The package has checked tool, way back and PKCE before these run.
public static class AuthorizeEndpoints
{
    public const string AuthorizePath = "/connect/authorize";
    public const string TokenPath = "/connect/token";

    public const string RevokePath = "/connect/revoke";

    private const string RequestParameter = "dl_request";
    private const string AnswerParameter = "dl_answer";
    private const string StudioPath = "/connect";
    private const int MaxQueryLength = 2_000;
    private const string Scheme = OpenIddictServerAspNetCoreDefaults.AuthenticationScheme;

    private static readonly TimeSpan _requestLifetime = TimeSpan.FromMinutes(10);

    public static IEndpointRouteBuilder MapAuthorizeEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet(AuthorizePath, Authorize).AllowAnonymous().RequireRateLimiting(RateLimiting.AuthPolicy).ExcludeFromDescription();
        endpoints.MapPost(TokenPath, Exchange).AllowAnonymous().ExcludeFromDescription();
        return endpoints;
    }

    // Where the browser goes after the answer in the Studio. The secret works once and for this request only.
    public static string AddressWithAnswer(AiSignInOptions options, AiConnectRequest request, string answer) =>
        $"{options.PublicOrigin}{AuthorizePath}{request.Query}{AnswerSuffix(request.Id.ToString(), answer)}";

    public static string NotAllowedPage(AiSignInOptions options) => $"{options.StudioOrigin}{StudioPath}?problem=not_allowed";

    public static string HashOf(string answer) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(answer)));

    private static async Task<IResult> Authorize(
        HttpContext context,
        DreamyLearnDbContext db,
        AiSignInOptions options,
        AiConnections connections,
        AiAccessCheck accessCheck,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var query = context.Request.QueryString.Value ?? string.Empty;
        var answer = context.Request.Query[AnswerParameter].ToString();
        if (answer.Length > 0)
        {
            return await FinishAsync(context.Request.Query[RequestParameter].ToString(), answer, query);
        }

        if (query.Length > MaxQueryLength)
        {
            return Results.Redirect(NotAllowedPage(options));
        }

        var request = new AiConnectRequest { Id = Guid.NewGuid(), ToolId = context.GetOpenIddictServerRequest()!.ClientId!, Query = query, ExpiresAt = now + _requestLifetime };
        db.AiConnectRequests.Add(request);
        await db.SaveChangesAsync(cancellationToken);
        return ToStudio(options, $"request={request.Id}");

        async Task<IResult> FinishAsync(string requestId, string givenAnswer, string givenQuery)
        {
            var hash = HashOf(givenAnswer);
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            // One database step: of many calls at once, only one uses the answer.
            var used = await db.AiConnectRequests
                .Where(stored => stored.AnswerHash == hash && stored.UsedAt == null && stored.ExpiresAt > now)
                .ExecuteUpdateAsync(setters => setters.SetProperty(stored => stored.UsedAt, (DateTimeOffset?)now), cancellationToken);
            var answered = used == 0
                ? null
                : await db.AiConnectRequests.AsNoTracking().FirstAsync(stored => stored.AnswerHash == hash, cancellationToken);
            if (answered is null || givenQuery != answered.Query + AnswerSuffix(requestId, givenAnswer))
            {
                return ToStudio(options, "problem=ended");
            }

            var staff = await StaffAccountLock.TakeAsync(db, answered.StaffId!.Value, cancellationToken);
            var isAllowed = answered.IsAllowed is true
                && staff is not null
                && (await accessCheck.AreasOfAsync(staff.Id, cancellationToken)).Count > 0;
            if (!isAllowed)
            {
                await transaction.CommitAsync(cancellationToken);
                return Refuse(Errors.AccessDenied, "The person did not allow this.");
            }

            var tool = KnownAiTools.Find(answered.ToolId)!;
            var principal = await connections.StartAsync(staff!, tool, cancellationToken);
            SecurityLog.Add(db, SecurityEvents.AiToolConnected, now, staff!.Id, staff.Id, tool.Name);
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return Results.SignIn(principal, authenticationScheme: Scheme);
        }
    }

    // First token after the code, and each renewal.
    private static async Task<IResult> Exchange(HttpContext context, AiAccessCheck accessCheck, CancellationToken cancellationToken)
    {
        var principal = (await context.AuthenticateAsync(Scheme)).Principal;
        // Refusing does not use up the token: after a pause the same connection works again.
        if (principal is null || (await accessCheck.AreasOfConnectionAsync(principal, cancellationToken)).Count == 0)
        {
            return Refuse(Errors.InvalidGrant, "This account has no AI access now.");
        }

        try
        {
            await context.SignInAsync(Scheme, principal);
            return Results.Empty;
        }
        catch (OpenIddictExceptions.ConcurrencyException)
        {
            // A copy came at the same moment and ended the connection while this call was making its tokens.
            return Results.Json(new { error = Errors.InvalidGrant }, statusCode: StatusCodes.Status400BadRequest);
        }
    }

    private static string AnswerSuffix(string requestId, string answer) => $"&{RequestParameter}={requestId}&{AnswerParameter}={answer}";

    private static IResult ToStudio(AiSignInOptions options, string query) =>
        Results.Redirect($"{options.StudioOrigin}{StudioPath}?{query}");

    private static IResult Refuse(string error, string description) => Results.Forbid(
        new AuthenticationProperties(new Dictionary<string, string?>
        {
            [OpenIddictServerAspNetCoreConstants.Properties.Error] = error,
            [OpenIddictServerAspNetCoreConstants.Properties.ErrorDescription] = description,
        }),
        [Scheme]);
}
