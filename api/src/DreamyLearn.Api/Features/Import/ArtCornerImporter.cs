using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Media;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Import;

// Fills an empty Art corner with the shipped pictures and crayons. Later runs change nothing: the Studio owns it then.
public static class ArtCornerImporter
{
    public static async Task<int> ImportAsync(
        DreamyLearnDbContext db,
        IMediaStorage storage,
        ArtCornerPublisher publisher,
        string directory,
        CancellationToken cancellationToken)
    {
        var filePath = Path.Combine(directory, "art-corner.json");
        if (!File.Exists(filePath)
            || await db.ArtKits.AnyAsync(cancellationToken)
            || await db.ColoringPages.AnyAsync(cancellationToken))
        {
            return 0;
        }

        var file = ArtCornerJson.Read<ArtCornerFile>(await File.ReadAllTextAsync(filePath, cancellationToken));
        for (var place = 0; place < file.Pictures.Count; place++)
        {
            await AddPictureAsync(db, storage, file.Pictures[place], place + 1, directory, cancellationToken);
        }

        var boxes = file.Boxes.Select(box => new CrayonBox(box.Id, box.Name, box.Colors, Shown: true)).ToList();
        await ArtCornerEndpoints.SaveKitAsync(db, boxes, file.Sizes, cancellationToken);
        await publisher.PublishAsync(await ArtCornerStore.ReadAsync(db, cancellationToken), cancellationToken);
        return file.Pictures.Count;
    }

    private static async Task AddPictureAsync(
        DreamyLearnDbContext db,
        IMediaStorage storage,
        PublishedPicture picture,
        int place,
        string directory,
        CancellationToken cancellationToken)
    {
        await using var content = File.OpenRead(Path.Combine(directory, "pictures", picture.Image));
        var asset = new MediaAsset
        {
            Id = Guid.CreateVersion7(),
            R2Key = $"media/image/coloring-{picture.Image}",
            Name = picture.Name.En,
            Kind = MediaKind.Image,
            Bytes = content.Length,
        };
        await storage.SaveAsync(asset.R2Key, content, "image/webp", cancellationToken);
        db.MediaAssets.Add(asset);
        db.ColoringPages.Add(new ColoringPage
        {
            Id = Guid.CreateVersion7(),
            NameJson = ArtCornerJson.Write(picture.Name),
            Theme = picture.Theme,
            MediaId = asset.Id,
            Shown = true,
            Sort = place,
            UpdatedAt = DateTimeOffset.UtcNow,
        });
    }
}
