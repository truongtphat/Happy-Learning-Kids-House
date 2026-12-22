using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Children;

public static class ChildEndpoints
{
    private const int MaxChildrenPerParent = 6;
    private const string ChildLimit = "child_limit";
    private const string InvalidVoice = "invalid_voice";
    private const string InvalidPin = "invalid_pin";
    private const string InvalidTimeLimit = "invalid_time_limit";

    public static IEndpointRouteBuilder MapChildEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/children")
            .WithTags("Children")
            .RequireAuthorization();

        group.MapGet("", ListChildren)
            .WithName("ListChildren")
            .Produces<IReadOnlyList<ChildResponse>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);
        group.MapPost("", CreateChild)
            .WithName("CreateChild")
            .Produces<ChildResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapPut("/{id:guid}", UpdateChild)
            .WithName("UpdateChild")
            .Produces<ChildResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapDelete("/{id:guid}", DeleteChild)
            .WithName("DeleteChild")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPut("/{id:guid}/time-limit", SetTimeLimit)
            .WithName("SetTimeLimit")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPut("/{id:guid}/pin", SetChildPin)
            .WithName("SetChildPin")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapDelete("/{id:guid}/pin", ClearChildPin)
            .WithName("ClearChildPin")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPost("/{id:guid}/pin/verify", VerifyChildPin)
            .WithName("VerifyChildPin")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .RequireRateLimiting(RateLimiting.PinPolicy);

        return endpoints;
    }

    private static async Task<Ok<List<ChildResponse>>> ListChildren(
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        var children = await db.ChildProfiles
            .Where(child => child.ParentId == parentId)
            .OrderBy(child => child.CreatedAt)
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(children.Select(ToResponse).ToList());
    }

    private static async Task<IResult> CreateChild(
        CreateChildRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = ChildRequestValidator.Validate(request, DateTimeOffset.UtcNow.Year);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var parentId = user.GetParentId();
        var childCount = await db.ChildProfiles.CountAsync(child => child.ParentId == parentId, cancellationToken);
        if (childCount >= MaxChildrenPerParent)
        {
            return Problem(StatusCodes.Status409Conflict, "Child limit reached.", ChildLimit);
        }

        var voiceErrors = await ValidateVoicesAsync(db, request.VoiceEnId, request.VoiceViId, cancellationToken);
        if (voiceErrors.Count > 0)
        {
            return InvalidRequest(voiceErrors);
        }

        var child = new ChildProfile
        {
            Id = Guid.NewGuid(),
            ParentId = parentId,
            Nickname = request.Nickname!.Trim(),
            AvatarId = request.AvatarId!,
            BirthYear = request.BirthYear,
            UiLocale = request.UiLocale!,
            VoiceEnId = request.VoiceEnId,
            VoiceViId = request.VoiceViId,
            AutoVoice = request.AutoVoice,
            CreatedAt = DateTimeOffset.UtcNow,
        };
        db.ChildProfiles.Add(child);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Created($"/children/{child.Id}", ToResponse(child));
    }

    private static async Task<IResult> UpdateChild(
        Guid id,
        UpdateChildRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = ChildRequestValidator.Validate(request, DateTimeOffset.UtcNow.Year);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var child = await FindOwnedChildAsync(db, user, id, cancellationToken);
        if (child is null)
        {
            return TypedResults.NotFound();
        }

        var voiceErrors = await ValidateVoicesAsync(db, request.VoiceEnId, request.VoiceViId, cancellationToken);
        if (voiceErrors.Count > 0)
        {
            return InvalidRequest(voiceErrors);
        }

        child.Nickname = request.Nickname!.Trim();
        child.AvatarId = request.AvatarId!;
        child.BirthYear = request.BirthYear;
        child.UiLocale = request.UiLocale!;
        child.VoiceEnId = request.VoiceEnId;
        child.VoiceViId = request.VoiceViId;
        child.AutoVoice = request.AutoVoice;
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Ok(ToResponse(child));
    }

    private static async Task<IResult> DeleteChild(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var child = await FindOwnedChildAsync(db, user, id, cancellationToken);
        if (child is null)
        {
            return TypedResults.NotFound();
        }

        db.ChildProfiles.Remove(child);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<IResult> SetTimeLimit(
        Guid id,
        SetTimeLimitRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        if (!request.IsValid())
        {
            return InvalidRequest([InvalidTimeLimit]);
        }

        var child = await FindOwnedChildAsync(db, user, id, cancellationToken);
        if (child is null)
        {
            return TypedResults.NotFound();
        }

        child.DailyLimitMinutes = request.Minutes!.Value;
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<IResult> SetChildPin(
        Guid id,
        SetPinRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        PasswordHasher<ChildProfile> passwordHasher,
        CancellationToken cancellationToken)
    {
        if (!PicturePin.Validate(request.Pictures))
        {
            return InvalidRequest([InvalidPin]);
        }

        var child = await FindOwnedChildAsync(db, user, id, cancellationToken);
        if (child is null)
        {
            return TypedResults.NotFound();
        }

        child.PicturePinHash = passwordHasher.HashPassword(child, PicturePin.Normalize(request.Pictures!));
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<IResult> ClearChildPin(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var child = await FindOwnedChildAsync(db, user, id, cancellationToken);
        if (child is null)
        {
            return TypedResults.NotFound();
        }

        child.PicturePinHash = null;
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.NoContent();
    }

    private static async Task<IResult> VerifyChildPin(
        Guid id,
        VerifyPinRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        PasswordHasher<ChildProfile> passwordHasher,
        CancellationToken cancellationToken)
    {
        var child = await FindOwnedChildAsync(db, user, id, cancellationToken);
        if (child is null)
        {
            return TypedResults.NotFound();
        }

        if (child.PicturePinHash is null)
        {
            return TypedResults.NoContent();
        }

        if (!PicturePin.Validate(request.Pictures))
        {
            return Problem(StatusCodes.Status401Unauthorized, "Invalid PIN.", InvalidPin);
        }

        var verification = passwordHasher.VerifyHashedPassword(
            child,
            child.PicturePinHash,
            PicturePin.Normalize(request.Pictures!));

        return verification == PasswordVerificationResult.Failed
            ? Problem(StatusCodes.Status401Unauthorized, "Invalid PIN.", InvalidPin)
            : TypedResults.NoContent();
    }

    private static Task<ChildProfile?> FindOwnedChildAsync(
        DreamyLearnDbContext db,
        ClaimsPrincipal user,
        Guid id,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        return db.ChildProfiles.FirstOrDefaultAsync(
            child => child.Id == id && child.ParentId == parentId,
            cancellationToken);
    }

    private static async Task<List<string>> ValidateVoicesAsync(
        DreamyLearnDbContext db,
        Guid? voiceEnId,
        Guid? voiceViId,
        CancellationToken cancellationToken)
    {
        var voiceIds = new[] { voiceEnId, voiceViId }.OfType<Guid>().Distinct().ToList();
        if (voiceIds.Count == 0)
        {
            return [];
        }

        var activeCount = await db.Voices.CountAsync(
            voice => voiceIds.Contains(voice.Id) && voice.Active,
            cancellationToken);

        return activeCount == voiceIds.Count ? [] : [InvalidVoice];
    }

    private static ChildResponse ToResponse(ChildProfile child) => new(
        child.Id,
        child.Nickname,
        child.AvatarId,
        child.BirthYear,
        child.UiLocale,
        child.VoiceEnId,
        child.VoiceViId,
        child.AutoVoice,
        child.PicturePinHash is not null,
        child.DailyLimitMinutes);

    private static ProblemHttpResult InvalidRequest(IReadOnlyList<string> errors) =>
        TypedResults.Problem(
            title: "Invalid request.",
            statusCode: StatusCodes.Status400BadRequest,
            extensions: new Dictionary<string, object?> { ["errors"] = errors });

    private static ProblemHttpResult Problem(int statusCode, string title, string errorCode) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = new[] { errorCode } });
}
