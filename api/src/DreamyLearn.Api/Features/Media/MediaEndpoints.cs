using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Media;

public sealed record MediaAssetResponse(
    Guid Id,
    string Kind,
    long Bytes,
    int? DurationMs,
    string R2Key,
    string? Name,
    string? Locale);

public static class MediaEndpoints
{
    private const string UnsupportedMediaCode = "unsupported_media";
    private const string VoiceNotFoundCode = "voice_not_found";
    private const string NotFoundCode = "not_found";
    private const string PrivateCache = "private, max-age=3600";
    private const string FormFileName = "file";

    public static IEndpointRouteBuilder MapMediaEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/media")
            .WithTags("Staff Media")
            .RequireAuthorization(StaffPolicies.StaffOnly);

        group.MapPost("", UploadMedia)
            .WithName("UploadStaffMedia")
            .RequireAuthorization(StaffPolicies.StaffAuthor)
            .Produces<MediaAssetResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status413PayloadTooLarge);
        group.MapGet("", ListMedia)
            .WithName("ListStaffMedia")
            .Produces<IReadOnlyList<MediaAssetResponse>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        endpoints.MapGet("/staff/media/{mediaId:guid}/content", GetMediaContent)
            .WithName("GetStaffMediaContent")
            .WithTags("Staff Media")
            .RequireAuthorization(StaffPolicies.OwnWork)
            .Produces<Stream>(StatusCodes.Status200OK, "application/octet-stream")
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound);

        return endpoints;
    }

    // Null for another kind of body, or a form that breaks off.
    private static async Task<IFormCollection?> ReadFormAsync(HttpRequest request, CancellationToken cancellationToken)
    {
        if (!request.HasFormContentType)
        {
            return null;
        }

        try
        {
            return await request.ReadFormAsync(cancellationToken);
        }
        catch (Exception exception) when (exception is InvalidDataException or IOException and not BadHttpRequestException)
        {
            return null;
        }
    }

    private static async Task<IResult> UploadMedia(
        HttpRequest request,
        DreamyLearnDbContext db,
        IMediaStorage storage,
        CancellationToken cancellationToken)
    {
        if (request.ContentLength > MediaRequestValidator.MaxUploadBodyBytes)
        {
            return FileTooLarge();
        }

        // Kestrel's global body limit is small for JSON; only this endpoint accepts the larger multipart body.
        var bodySizeFeature = request.HttpContext.Features.Get<IHttpMaxRequestBodySizeFeature>();
        if (bodySizeFeature is { IsReadOnly: false })
        {
            bodySizeFeature.MaxRequestBodySize = MediaRequestValidator.MaxUploadBodyBytes;
        }

        if (await ReadFormAsync(request, cancellationToken) is not { } form)
        {
            return Problem(StatusCodes.Status400BadRequest, "Send the file as a form.", UnsupportedMediaCode);
        }

        var fields = new MediaUploadRequest(FormValue(form, "kind"), FormValue(form, "locale"), FormValue(form, "voiceId"), FormValue(form, "name")?.Trim());
        var file = form.Files.GetFile(FormFileName);
        var errors = MediaRequestValidator.ValidateUpload(fields, file is not null);
        if (errors.Count > 0 || file is null)
        {
            return InvalidRequest(errors);
        }

        if (!MediaRequestValidator.TryParseKind(fields.Kind, out var kind))
        {
            return InvalidRequest([MediaRequestValidator.InvalidKind]);
        }

        if (MediaRequestValidator.IsTooLarge(kind, file.Length))
        {
            return FileTooLarge();
        }

        var sniffed = await SniffAsync(file, cancellationToken);
        if (sniffed is null || sniffed.Kind != kind)
        {
            return Problem(StatusCodes.Status400BadRequest, "Unsupported media type.", UnsupportedMediaCode);
        }

        Guid? voiceId = fields.VoiceId is null ? null : Guid.Parse(fields.VoiceId);
        if (voiceId is { } requestedVoiceId
            && !await db.Voices.AnyAsync(voice => voice.Id == requestedVoiceId, cancellationToken))
        {
            return Problem(StatusCodes.Status400BadRequest, "Voice not found.", VoiceNotFoundCode);
        }

        var assetId = Guid.CreateVersion7();
        var asset = new MediaAsset
        {
            Id = assetId,
            R2Key = CreateStorageKey(kind, assetId, sniffed.Extension),
            Name = string.IsNullOrEmpty(fields.Name) ? null : fields.Name,
            Kind = kind,
            Locale = fields.Locale,
            VoiceId = voiceId,
            Bytes = file.Length,
            DurationMs = null,
        };

        await using (var content = file.OpenReadStream())
        {
            await storage.SaveAsync(asset.R2Key, content, sniffed.ContentType, cancellationToken);
        }

        db.MediaAssets.Add(asset);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            await storage.DeleteAsync(asset.R2Key, cancellationToken);
            throw;
        }

        return TypedResults.Created((string?)null, ToResponse(asset));
    }

    private static async Task<IResult> ListMedia(
        [AsParameters] MediaListQuery query,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = MediaRequestValidator.ValidateListQuery(query);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var assets = db.MediaAssets.AsNoTracking().InLibrary();
        if (MediaRequestValidator.TryParseKind(query.Kind, out var kind))
        {
            assets = assets.Where(asset => asset.Kind == kind);
        }

        if (query.Locale is not null)
        {
            assets = assets.Where(asset => asset.Locale == query.Locale);
        }

        // Ids are UUIDv7, so descending id order is newest first.
        var listed = await assets
            .OrderByDescending(asset => asset.Id)
            .Take(MediaRequestValidator.MaxListedMedia)
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(listed.Select(ToResponse).ToList());
    }

    private static async Task<IResult> GetMediaContent(
        Guid mediaId,
        ClaimsPrincipal user,
        HttpResponse response,
        DreamyLearnDbContext db,
        IMediaStorage storage,
        CancellationToken cancellationToken)
    {
        var assets = db.MediaAssets.AsNoTracking();
        // Staff review waiting uploads of others; contributors see the library and their own.
        var visible = StaffPolicies.Allows(user.GetStaffRole(), StaffPolicies.StaffOnly) ? assets : assets.UsableBy(user.GetStaffId());
        var asset = await visible.FirstOrDefaultAsync(candidate => candidate.Id == mediaId, cancellationToken);
        var contentType = asset is null ? null : MediaSniffer.ContentTypeOf(asset.Kind, asset.R2Key);
        var content = asset is null || contentType is null ? null : await storage.OpenReadAsync(asset.R2Key, cancellationToken);
        if (content is null)
        {
            return Problem(StatusCodes.Status404NotFound, "Media not found.", NotFoundCode);
        }

        response.Headers.ContentDisposition = "inline";
        response.Headers.CacheControl = PrivateCache;
        return TypedResults.Stream(content, contentType);
    }

    private static async Task<SniffedMedia?> SniffAsync(IFormFile file, CancellationToken cancellationToken)
    {
        await using var stream = file.OpenReadStream();
        var header = new byte[MediaSniffer.HeaderLength];
        var read = await stream.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, cancellationToken);
        return MediaSniffer.Detect(header.AsSpan(0, read));
    }

    private static string CreateStorageKey(MediaKind kind, Guid id, string extension) =>
        $"media/{MediaRequestValidator.ToWireName(kind)}/{id:D}.{extension}";

    private static string? FormValue(IFormCollection form, string name)
    {
        var value = form[name].ToString();
        return string.IsNullOrEmpty(value) ? null : value;
    }

    private static MediaAssetResponse ToResponse(MediaAsset asset) =>
        new(asset.Id, MediaRequestValidator.ToWireName(asset.Kind), asset.Bytes, asset.DurationMs, asset.R2Key, asset.Name, asset.Locale);

    private static ProblemHttpResult InvalidRequest(IReadOnlyList<string> errors) =>
        TypedResults.Problem(
            title: "Invalid request.",
            statusCode: StatusCodes.Status400BadRequest,
            extensions: new Dictionary<string, object?> { ["errors"] = errors });

    private static ProblemHttpResult FileTooLarge() =>
        Problem(StatusCodes.Status413PayloadTooLarge, "File too large.", MediaRequestValidator.FileTooLarge);

    private static ProblemHttpResult Problem(int statusCode, string title, string errorCode) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = new[] { errorCode } });
}
