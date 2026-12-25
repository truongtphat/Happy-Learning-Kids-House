using System.ComponentModel;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Media.Pictures;
using DreamyLearn.Api.Features.Media.Uploads;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Design;

[McpServerToolType]
public sealed class PictureTools(DreamyLearnDbContext db, PictureUploads uploads, AiSignInOptions options)
{
    public const int PageSize = 50;

    [ForEveryArea]
    [McpServerTool(Name = "find_pictures", Title = "Find pictures", ReadOnly = true, OpenWorld = false)]
    [Description("Pictures you can use: the library and your own uploads, the newest first. Use the file name in a lesson, scene or coloring picture. "
        + "At most 50; ask again with nextCursor for more.")]
    public async Task<CallToolResult> FindPicturesAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("Words in the name. Accents and capitals do not matter.")] string? search = null,
        [Description("true: only your own uploads that nothing accepted uses yet.")] bool onlyOwn = false,
        [Description("nextCursor of the answer before.")] Guid? cursor = null,
        CancellationToken cancellationToken = default)
    {
        var staffId = request.Caller().StaffId;
        var words = SearchText.WordsOf(search);
        var pictures = await db.MediaAssets.AsNoTracking()
            .UsableBy(staffId)
            .Where(asset => asset.Kind == MediaKind.Image && (!onlyOwn || asset.OwnerId == staffId) && (cursor == null || asset.Id < cursor))
            .OrderByDescending(asset => asset.Id)
            .Select(asset => new { asset.Id, asset.R2Key, asset.Name, asset.Bytes, IsOwn = asset.OwnerId != null })
            .ToListAsync(cancellationToken);
        var found = pictures.Where(picture => SearchText.Contains(picture.Name ?? string.Empty, words)).Take(PageSize + 1).ToList();
        return ToolAnswer.Of(new
        {
            pictures = found.Take(PageSize).Select(picture => new
            {
                file = PictureFiles.NameOf(picture.R2Key),
                picture.Bytes,
                picture.IsOwn,
                content = new { picture.Name },
            }),
            nextCursor = found.Count > PageSize ? found[PageSize - 1].Id : (Guid?)null,
            note = ToolAnswer.ContentNote,
        });
    }

    [ForEveryArea]
    [McpServerTool(Name = "start_picture_upload", Title = "Upload a picture", Destructive = false, OpenWorld = false)]
    [Description("Gives an address for one picture. Send the file there yourself with PUT within 10 minutes; the answer has the file name to use. "
        + "Never put picture data into the conversation. Only own or freely usable pictures, without real people, brands or known characters.")]
    public async Task<CallToolResult> StartPictureUploadAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("What it shows, in a few words.")] string name,
        [Description("Lesson: a picture in an activity. Coloring: dark lines on white; the white becomes clear. "
            + "Background: of a scene. Friend: a figure in a scene; the white around it becomes clear.")] PictureUse use,
        [Description("Where it comes from, for example: drawn for DreamyLearn, or the address and licence.")] string source,
        [Description("The program or AI that drew it.")] string tool,
        CancellationToken cancellationToken = default)
    {
        if (PlainText.Read(name, MediaAsset.MaxNameLength) is not { } plainName
            || PlainText.Read(source, PictureUpload.MaxSourceLength) is not { } plainSource
            || PlainText.Read(tool, PictureUpload.MaxDrawnWithLength) is not { } plainTool)
        {
            return ToolAnswer.Problem(McpErrors.InvalidPictureText);
        }

        var caller = request.Caller();
        var secret = await uploads.StartAsync(caller.StaffId, new NewPicture(plainName, use, plainSource, plainTool, caller.Client), cancellationToken);
        if (secret is null)
        {
            return ToolAnswer.Problem(PictureUploads.TooManyWaiting);
        }

        var limits = PictureLimits.Of(use);
        return ToolAnswer.Of(new
        {
            method = "PUT",
            address = $"{options.PublicOrigin}{UploadAddress.Folder}/{secret}",
            validMinutes = (int)UploadAddress.ValidFor.TotalMinutes,
            send = new { types = "PNG, JPG or WebP", maxBytes = MediaRequestValidator.MaxImageBytes, maxSide = PictureCleaner.MaxSide },
            becomes = new { type = "WebP", maxSide = limits.Side, maxBytes = limits.Bytes },
            example = "curl --upload-file picture.png ADDRESS",
            next = "The address works once, also when the file is refused. The answer has the file name to use.",
        });
    }
}
