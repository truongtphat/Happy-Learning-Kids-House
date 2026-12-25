using System.Text;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Media;

namespace DreamyLearn.Api.Features.ArtCorner;

public sealed class ArtCornerPublisher(DreamyLearnDbContext db, IMediaStorage storage)
{
    public const string Folder = "packs/art-corner";
    public const string FileKey = $"{Folder}/art-corner.json";

    // Pictures first: when one cannot be copied, the old file stays and still finds everything it names.
    // Old pictures are never deleted, because a device may still open the file from yesterday.
    public async Task PublishAsync(StoredArtCorner stored, CancellationToken cancellationToken)
    {
        var kit = stored.Kit ?? throw new InvalidOperationException("The Art corner has no crayons yet.");
        foreach (var picture in stored.Pictures.Where(picture => picture.Page.Shown))
        {
            await CopyAsync(picture, cancellationToken);
        }

        var json = ArtCornerJson.Write(ArtCornerStore.ToFile(stored));
        using var content = new MemoryStream(Encoding.UTF8.GetBytes(json));
        await storage.SaveAsync(FileKey, content, "application/json", cancellationToken);

        kit.PublishedJson = json;
        kit.PublishedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
    }

    private async Task CopyAsync(StoredPicture picture, CancellationToken cancellationToken)
    {
        await using var content = await storage.OpenReadAsync(picture.MediaKey, cancellationToken)
            ?? throw new FileNotFoundException("A coloring picture is missing in the media storage.", picture.MediaKey);
        var contentType = Path.GetExtension(picture.MediaKey) == ".png" ? "image/png" : "image/webp";
        await storage.SaveAsync($"{Folder}/{ArtCornerStore.ImageName(picture)}", content, contentType, cancellationToken);
    }
}
