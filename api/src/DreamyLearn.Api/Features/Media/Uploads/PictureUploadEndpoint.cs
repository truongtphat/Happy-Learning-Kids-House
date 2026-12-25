using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Media.Pictures;
using Microsoft.AspNetCore.Cors;

namespace DreamyLearn.Api.Features.Media.Uploads;

public sealed record UploadedPicture(string File, long Bytes);

/// <summary>Takes the file of an AI tool. Each answer says in words what to do, because the tool sees nothing else.</summary>
public static class PictureUploadEndpoint
{
    private const string AskAgain = " This address is used up: ask for a new one with start_picture_upload.";

    private static readonly Dictionary<string, string> _explanations = new(StringComparer.Ordinal)
    {
        [PictureCleaner.UnsupportedMedia] = "This is not a complete PNG, JPG or WebP picture.",
        [PictureCleaner.TooManyPoints] = "A picture may have at most 4096 points on each side.",
        [PictureCleaner.TooDetailed] = "The picture has too much detail for the size limit. Make it simpler.",
        [PictureUploads.AddressNotValid] = "The access has ended.",
        [PictureUploads.TooManyWaiting] = "This person has too many pictures that nothing uses yet.",
    };

    public static IEndpointRouteBuilder MapPictureUploads(this IEndpointRouteBuilder endpoints)
    {
        // Not in the API description: only AI tools get such an address, and no page in a browser may use it.
        endpoints.MapPut(UploadAddress.Folder + "/{secret}", UploadAsync)
            .AllowAnonymous()
            .WithMetadata(new DisableCorsAttribute())
            .ExcludeFromDescription();
        return endpoints;
    }

    private static async Task<IResult> UploadAsync(string secret, HttpRequest request, PictureUploads uploads, CancellationToken cancellationToken)
    {
        if (await uploads.TakeAsync(secret, cancellationToken) is not { } upload)
        {
            return ApiProblem.Create(
                StatusCodes.Status404NotFound,
                "This address does not work, or no longer. Ask for a new one with start_picture_upload.",
                PictureUploads.AddressNotValid);
        }

        if (await ReadAsync(request, cancellationToken) is not { } file)
        {
            return ApiProblem.Create(StatusCodes.Status413PayloadTooLarge, "The file may have at most 2 MB." + AskAgain, MediaRequestValidator.FileTooLarge);
        }

        var (asset, error) = await uploads.SaveAsync(upload, file, cancellationToken);
        return asset is null
            ? ApiProblem.Create(StatusCodes.Status400BadRequest, _explanations[error!] + AskAgain, error!)
            : TypedResults.Ok(new UploadedPicture(PictureFiles.NameOf(asset.R2Key), asset.Bytes));
    }

    // Null when it is too large, also when the request did not say its length.
    private static async Task<byte[]?> ReadAsync(HttpRequest request, CancellationToken cancellationToken)
    {
        if (request.ContentLength > MediaRequestValidator.MaxImageBytes)
        {
            return null;
        }

        using var file = new MemoryStream();
        var part = new byte[81920];
        int read;
        while ((read = await request.Body.ReadAsync(part, cancellationToken)) > 0)
        {
            if (file.Length + read > MediaRequestValidator.MaxImageBytes)
            {
                return null;
            }

            file.Write(part, 0, read);
        }

        return file.ToArray();
    }
}
