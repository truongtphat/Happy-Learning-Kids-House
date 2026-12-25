using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Import;

// Puts the authored lesson pictures into the media library; safe to run again (one row per file name).
public static class ArtImporter
{
    private const string FilePattern = "*.webp";
    private const string ContentType = "image/webp";

    public static async Task<int> ImportAsync(
        DreamyLearnDbContext db,
        IMediaStorage storage,
        string artDirectory,
        CancellationToken cancellationToken)
    {
        if (!Directory.Exists(artDirectory))
        {
            return 0;
        }

        var paths = Directory.GetFiles(artDirectory, FilePattern);
        foreach (var path in paths)
        {
            await ImportPictureAsync(db, storage, path, Path.GetFileName(path), NameFor(path), cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
        return paths.Length;
    }

    public static string NameFor(string path) => Path.GetFileNameWithoutExtension(path).Replace('-', ' ');

    // Saving the new row is up to the caller.
    public static async Task ImportPictureAsync(
        DreamyLearnDbContext db,
        IMediaStorage storage,
        string path,
        string fileName,
        string name,
        CancellationToken cancellationToken)
    {
        // Packs find a picture by the file name at the end of its key, and lessons use these names.
        var key = $"media/image/{fileName}";
        await using var content = File.OpenRead(path);
        await storage.SaveAsync(key, content, ContentType, cancellationToken);

        var asset = await db.MediaAssets.FirstOrDefaultAsync(existing => existing.R2Key == key, cancellationToken);
        if (asset is not null)
        {
            asset.Bytes = content.Length;
            return;
        }

        db.MediaAssets.Add(new MediaAsset
        {
            Id = Guid.CreateVersion7(),
            R2Key = key,
            Name = name,
            Kind = MediaKind.Image,
            Bytes = content.Length,
        });
    }
}
