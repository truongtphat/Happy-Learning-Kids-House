using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Media.Uploads;
using Microsoft.AspNetCore.Http.Features;

namespace DreamyLearn.Api.Features.Mcp;

/// <summary>Looks at a call before anything reads it.</summary>
public sealed class McpGate(RequestDelegate next, AiSignInOptions options)
{
    public const int MaxBodyBytes = 512 * 1024;

    // AI tools send no Origin, only pages in a browser do. Ours and the websites on our list may.
    private readonly HashSet<string> _origins = KnownAiTools.All
        .Where(tool => !tool.IsNative)
        .SelectMany(tool => tool.WaysBack)
        .Select(address => address.GetLeftPart(UriPartial.Authority))
        .Append(options.PublicOrigin)
        .ToHashSet(StringComparer.OrdinalIgnoreCase);

    public Task InvokeAsync(HttpContext context)
    {
        if (!AiSignInOptions.IsForAiTools(context.Request.Path))
        {
            return next(context);
        }

        if (context.Request.Headers.Origin is { Count: > 0 } origins && !origins.All(origin => origin is not null && _origins.Contains(origin)))
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        }

        // The upload explains itself when a file is too large, so it only needs a little more room than its own limit.
        var isUpload = context.Request.Path.StartsWithSegments(UploadAddress.Folder, StringComparison.OrdinalIgnoreCase);
        if (!isUpload && context.Request.ContentLength > MaxBodyBytes)
        {
            context.Response.StatusCode = StatusCodes.Status413PayloadTooLarge;
            return Task.CompletedTask;
        }

        // For bodies that do not say their length.
        if (context.Features.Get<IHttpMaxRequestBodySizeFeature>() is { IsReadOnly: false } size)
        {
            size.MaxRequestBodySize = isUpload ? MediaRequestValidator.MaxImageBytes + MaxBodyBytes : MaxBodyBytes;
        }

        return next(context);
    }
}
