using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Access;

// What an adult controls: how long a child may play, on which devices, and the PIN that renews offline.
public static class AccessEndpoints
{
    private const string InvalidPassEnd = "invalid_pass_end";
    private const string InvalidGrownUpPin = "invalid_grown_up_pin";

    public static IEndpointRouteBuilder MapAccessEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var child = endpoints.MapGroup("/children/{id:guid}")
            .WithTags("Access")
            .RequireAuthorization();

        child.MapGet("/pass", GetPass)
            .WithName("GetAccessPass")
            .Produces<AccessPassResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        child.MapPut("/pass", OpenPass)
            .WithName("OpenAccessPass")
            .Produces<AccessPassResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .RequireRateLimiting(RateLimiting.PasswordPolicy);
        child.MapDelete("/pass", EndPass)
            .WithName("EndAccessPass")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        child.MapPost("/link-codes", CreateLinkCode)
            .WithName("CreateLinkCode")
            .Produces<LinkCodeResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        child.MapGet("/devices", ListDevices)
            .WithName("ListLinkedDevices")
            .Produces<IReadOnlyList<LinkedDeviceResponse>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        child.MapDelete("/devices/{deviceId:guid}", DisconnectDevice)
            .WithName("DisconnectDevice")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        var pin = endpoints.MapGroup("/account/grown-up-pin")
            .WithTags("Access")
            .RequireAuthorization();
        pin.MapGet("", GetGrownUpPin)
            .WithName("GetGrownUpPin")
            .Produces<GrownUpPinResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);
        pin.MapPut("", SetGrownUpPin)
            .WithName("SetGrownUpPin")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .RequireRateLimiting(RateLimiting.PasswordPolicy);

        return endpoints;
    }

    private static async Task<IResult> GetPass(Guid id, ClaimsPrincipal user, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        if (!await OwnsChildAsync(db, user, id, cancellationToken))
        {
            return TypedResults.NotFound();
        }

        var pass = await ChildAccessReader.FindCurrentPassAsync(db, id, cancellationToken);
        return TypedResults.Ok(ToResponse(pass, DateTimeOffset.UtcNow));
    }

    private static async Task<IResult> OpenPass(
        Guid id,
        OpenPassRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        PasswordHasher<ParentAccount> passwordHasher,
        CancellationToken cancellationToken)
    {
        if (!await OwnsChildAsync(db, user, id, cancellationToken))
        {
            return TypedResults.NotFound();
        }

        var now = DateTimeOffset.UtcNow;
        if (request.EndsAt is not { } endsAt || !AccessPassRules.IsValidEnd(endsAt, now))
        {
            return ApiProblem.BadRequest(InvalidPassEnd);
        }

        var check = await ParentPasswordCheck.VerifyAsync(db, passwordHasher, user.GetParentId(), request.Password, cancellationToken);
        if (check.Problem is not null)
        {
            return check.Problem;
        }

        var pass = new AccessPass
        {
            Id = Guid.NewGuid(),
            ChildId = id,
            CreatedAt = now,
            EndsAt = endsAt.ToUniversalTime(),
            RenewedOnDevice = false,
        };
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await EndOpenPassesAsync(db, id, now, cancellationToken);
        db.AccessPasses.Add(pass);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return TypedResults.Ok(ToResponse(pass, now));
    }

    // No password: ending access is always safe.
    private static async Task<IResult> EndPass(Guid id, ClaimsPrincipal user, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        if (!await OwnsChildAsync(db, user, id, cancellationToken))
        {
            return TypedResults.NotFound();
        }

        await EndOpenPassesAsync(db, id, DateTimeOffset.UtcNow, cancellationToken);
        return TypedResults.NoContent();
    }

    private static async Task<IResult> CreateLinkCode(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TokenService tokenService,
        HttpResponse response,
        CancellationToken cancellationToken)
    {
        if (!await OwnsChildAsync(db, user, id, cancellationToken))
        {
            return TypedResults.NotFound();
        }

        var now = DateTimeOffset.UtcNow;
        var code = LinkCodes.Create();
        // Only the newest code of a child works; expired codes of everyone are cleaned up on the way.
        await db.DeviceLinkCodes
            .Where(entry => entry.ChildId == id || entry.ExpiresAt <= now)
            .ExecuteDeleteAsync(cancellationToken);
        var stored = new DeviceLinkCode
        {
            Id = Guid.NewGuid(),
            ChildId = id,
            CodeHash = tokenService.HashRefreshToken(code),
            ExpiresAt = now + LinkCodes.Lifetime,
        };
        db.DeviceLinkCodes.Add(stored);
        await db.SaveChangesAsync(cancellationToken);

        response.Headers.CacheControl = "no-store";
        return TypedResults.Json(new LinkCodeResponse(code, stored.ExpiresAt), statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> ListDevices(Guid id, ClaimsPrincipal user, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        if (!await OwnsChildAsync(db, user, id, cancellationToken))
        {
            return TypedResults.NotFound();
        }

        var devices = await db.DeviceLinks
            .Where(link => link.ChildId == id)
            .OrderBy(link => link.LinkedAt)
            .Select(link => new LinkedDeviceResponse(link.Id, link.DeviceKind, link.LinkedAt, link.LastSeenAt))
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(devices);
    }

    private static async Task<IResult> DisconnectDevice(
        Guid id,
        Guid deviceId,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        if (!await OwnsChildAsync(db, user, id, cancellationToken))
        {
            return TypedResults.NotFound();
        }

        var removed = await db.DeviceLinks
            .Where(link => link.Id == deviceId && link.ChildId == id)
            .ExecuteDeleteAsync(cancellationToken);
        return removed == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    private static async Task<IResult> GetGrownUpPin(ClaimsPrincipal user, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        var isSet = await db.ParentAccounts.AnyAsync(
            parent => parent.Id == parentId && parent.GrownUpPinHash != null,
            cancellationToken);
        return TypedResults.Ok(new GrownUpPinResponse(isSet));
    }

    private static async Task<IResult> SetGrownUpPin(
        SetGrownUpPinRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        PasswordHasher<ParentAccount> passwordHasher,
        CancellationToken cancellationToken)
    {
        if (!GrownUpPin.IsValid(request.Pin))
        {
            return ApiProblem.BadRequest(InvalidGrownUpPin);
        }

        var check = await ParentPasswordCheck.VerifyAsync(db, passwordHasher, user.GetParentId(), request.Password, cancellationToken);
        if (check.Parent is null)
        {
            return check.Problem!;
        }

        check.Parent.GrownUpPinHash = GrownUpPin.Hash(request.Pin!);
        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    private static Task<bool> OwnsChildAsync(DreamyLearnDbContext db, ClaimsPrincipal user, Guid childId, CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        return db.ChildProfiles.AnyAsync(child => child.Id == childId && child.ParentId == parentId, cancellationToken);
    }

    private static Task<int> EndOpenPassesAsync(DreamyLearnDbContext db, Guid childId, DateTimeOffset now, CancellationToken cancellationToken) =>
        db.AccessPasses
            .Where(pass => pass.ChildId == childId && pass.EndedAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(pass => pass.EndedAt, (DateTimeOffset?)now), cancellationToken);

    private static AccessPassResponse ToResponse(AccessPass? pass, DateTimeOffset now) =>
        new(pass?.EndsAt, pass?.EndsAt > now, pass?.RenewedOnDevice ?? false);
}
