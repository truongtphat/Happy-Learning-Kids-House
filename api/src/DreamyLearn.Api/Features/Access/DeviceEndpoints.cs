using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Sync;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Access;

// A linked device is not an account. Its cookie reaches only these endpoints, and only its own child.
public static class DeviceEndpoints
{
    public const string CookieName = "dl_device";

    private const string CookiePath = "/device";
    private const int MaxDevicesPerChild = 10;
    // The longest lifetime browsers accept for a cookie; every use renews it.
    private const int LinkDays = 400;
    private const string InvalidLinkCode = "invalid_link_code";
    private const string DeviceLimit = "device_limit";
    // The device deletes the child's data only on DeviceUnlinked, never because its cookie is missing.
    private const string DeviceUnlinked = "device_unlinked";
    private const string DeviceUnknown = "device_unknown";

    private static readonly string[] _deviceKinds = ["phone", "tablet", "desktop"];

    public static IEndpointRouteBuilder MapDeviceEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup(CookiePath)
            .WithTags("Device")
            .AllowAnonymous();

        group.MapPost("/link", LinkDevice)
            .WithName("LinkDevice")
            .Produces<DeviceChildResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .RequireRateLimiting(RateLimiting.AuthPolicy);
        group.MapPost("/sync", SyncDevice)
            .WithName("SyncDevice")
            .Produces<SyncResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        return endpoints;
    }

    private static async Task<IResult> LinkDevice(
        LinkDeviceRequest request,
        DreamyLearnDbContext db,
        TokenService tokenService,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        if (LinkCodes.Normalize(request.Code) is not { } code || !_deviceKinds.Contains(request.DeviceKind))
        {
            return ApiProblem.BadRequest(InvalidLinkCode);
        }

        var now = DateTimeOffset.UtcNow;
        var codeHash = tokenService.HashRefreshToken(code);
        var childId = await db.DeviceLinkCodes
            .Where(entry => entry.CodeHash == codeHash && entry.ExpiresAt > now)
            .Select(entry => (Guid?)entry.ChildId)
            .FirstOrDefaultAsync(cancellationToken);
        var child = await db.ChildProfiles.AsNoTracking().FirstOrDefaultAsync(profile => profile.Id == childId, cancellationToken);
        if (child is null)
        {
            return ApiProblem.BadRequest(InvalidLinkCode);
        }

        if (await db.DeviceLinks.CountAsync(link => link.ChildId == child.Id, cancellationToken) >= MaxDevicesPerChild)
        {
            return ApiProblem.Create(StatusCodes.Status409Conflict, "Device limit reached.", DeviceLimit);
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // Deleting the code decides a race: only one of two devices sees a deleted row.
        if (await db.DeviceLinkCodes.Where(entry => entry.CodeHash == codeHash).ExecuteDeleteAsync(cancellationToken) == 0)
        {
            return ApiProblem.BadRequest(InvalidLinkCode);
        }

        // A device that is linked again replaces its earlier link.
        if (httpContext.Request.Cookies[CookieName] is { Length: > 0 } previousToken)
        {
            var previousHash = tokenService.HashRefreshToken(previousToken);
            await db.DeviceLinks.Where(link => link.TokenHash == previousHash).ExecuteDeleteAsync(cancellationToken);
        }

        var issued = tokenService.CreateRefreshToken();
        db.DeviceLinks.Add(new DeviceLink
        {
            Id = Guid.NewGuid(),
            ChildId = child.Id,
            TokenHash = issued.Hash,
            DeviceKind = request.DeviceKind!,
            LinkedAt = now,
            LastSeenAt = now,
        });
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        AppendCookie(httpContext.Response, issued.Token, now);
        var access = await ChildAccessReader.ReadAsync(db, child.Id, now, cancellationToken);
        return TypedResults.Json(
            new DeviceChildResponse(child.Id, child.Nickname, child.AvatarId, access),
            statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> SyncDevice(
        SyncRequest request,
        DreamyLearnDbContext db,
        TokenService tokenService,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var token = httpContext.Request.Cookies[CookieName];
        if (string.IsNullOrEmpty(token))
        {
            return Unauthorized(DeviceUnknown);
        }

        var now = DateTimeOffset.UtcNow;
        var tokenHash = tokenService.HashRefreshToken(token);
        var link = await db.DeviceLinks.AsNoTracking().FirstOrDefaultAsync(entry => entry.TokenHash == tokenHash, cancellationToken);
        if (link is null || link.LastSeenAt.AddDays(LinkDays) <= now)
        {
            return Unauthorized(DeviceUnlinked);
        }

        if (link.ChildId != request.ChildId)
        {
            return TypedResults.NotFound();
        }

        await db.DeviceLinks
            .Where(entry => entry.Id == link.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(entry => entry.LastSeenAt, now), cancellationToken);
        AppendCookie(httpContext.Response, token, now);
        return await SyncEndpoints.SyncChildAsync(request, db, cancellationToken);
    }

    private static ProblemHttpResult Unauthorized(string errorCode) =>
        ApiProblem.Create(StatusCodes.Status401Unauthorized, "This device is not linked.", errorCode);

    private static void AppendCookie(HttpResponse response, string token, DateTimeOffset now) =>
        response.Cookies.Append(CookieName, token, new CookieOptions
        {
            HttpOnly = true,
            Secure = true,
            SameSite = SameSiteMode.Strict,
            Path = CookiePath,
            Expires = now.AddDays(LinkDays),
        });
}
