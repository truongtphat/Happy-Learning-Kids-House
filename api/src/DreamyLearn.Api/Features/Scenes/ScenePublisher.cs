using System.Text;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Packs;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Scenes;

public sealed record ScenePictures(IReadOnlyList<MediaAsset> Found, IReadOnlyList<string> Missing);

public sealed class ScenePublisher(DreamyLearnDbContext db, IMediaStorage storage, CatalogPublisher catalog)
{
    private const string MediaFolder = "media/image";

    public static string FolderOf(string slug, int version) => $"packs/scenes/{slug}/v{version}";

    public async Task<ScenePictures> FindPicturesAsync(SceneContent content, CancellationToken cancellationToken)
    {
        var keys = SceneContentRules.Pictures(content).Select(name => $"{MediaFolder}/{name}").ToList();
        var found = await db.MediaAssets.AsNoTracking()
            .Where(asset => asset.Kind == MediaKind.Image && keys.Contains(asset.R2Key))
            .ToListAsync(cancellationToken);
        var missing = keys.Except(found.Select(asset => asset.R2Key), StringComparer.Ordinal).Select(NameOf).ToList();
        return new ScenePictures(found, missing);
    }

    // One transaction: the new row holds the version number while the files are written, and a failure takes it back.
    // Children keep the old version until the end, and trying again writes the same folder.
    public async Task PublishAsync(Scene scene, SceneFile file, IReadOnlyList<MediaAsset> pictures, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await AddVersionAsync(scene, file, pictures, cancellationToken);
        await catalog.PublishAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    // The new version and its files, inside the transaction of the caller.
    public async Task AddVersionAsync(Scene scene, SceneFile file, IReadOnlyList<MediaAsset> pictures, CancellationToken cancellationToken)
    {
        var latest = await db.SceneVersions
            .Where(version => version.SceneId == scene.Id)
            .MaxAsync(version => (int?)version.Version, cancellationToken);
        var next = (latest ?? 0) + 1;
        var json = SceneJson.Write(file);
        db.SceneVersions.Add(new SceneVersion
        {
            SceneId = scene.Id,
            Version = next,
            ContentJson = json,
            PublishedAt = DateTimeOffset.UtcNow,
        });
        scene.CurrentPublishedVersion = next;
        await db.SaveChangesAsync(cancellationToken);

        var folder = FolderOf(scene.Slug, next);
        foreach (var picture in pictures)
        {
            await CopyAsync(picture, folder, cancellationToken);
        }

        var entries = pictures
            .Select(picture => new SceneFileEntry(NameOf(picture.R2Key), picture.Bytes))
            .Prepend(new SceneFileEntry("scene.json", Encoding.UTF8.GetByteCount(json)))
            .ToList();
        await SaveJsonAsync($"{folder}/files.json", SceneJson.Write(new SceneFileList(entries)), cancellationToken);
        await SaveJsonAsync($"{folder}/scene.json", json, cancellationToken);
    }

    private async Task CopyAsync(MediaAsset picture, string folder, CancellationToken cancellationToken)
    {
        await using var content = await storage.OpenReadAsync(picture.R2Key, cancellationToken)
            ?? throw new FileNotFoundException("A scene picture is missing in the media storage.", picture.R2Key);
        await storage.SaveAsync($"{folder}/{NameOf(picture.R2Key)}", content, "image/webp", cancellationToken);
    }

    private async Task SaveJsonAsync(string key, string json, CancellationToken cancellationToken)
    {
        using var content = new MemoryStream(Encoding.UTF8.GetBytes(json));
        await storage.SaveAsync(key, content, "application/json", cancellationToken);
    }

    private static string NameOf(string key) => key[(MediaFolder.Length + 1)..];
}
