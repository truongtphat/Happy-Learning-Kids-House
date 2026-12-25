using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Scenes;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Import;

// Brings in shipped scenes the database does not have yet, published and in use as in the catalog.
// A scene that exists is left alone, and so is the choice of its islands and lessons: the Studio owns both then.
public static class SceneImporter
{
    public static async Task<int> ImportAsync(
        DreamyLearnDbContext db,
        IMediaStorage storage,
        ScenePublisher publisher,
        CatalogFile catalog,
        string directory,
        CancellationToken cancellationToken)
    {
        if (!Directory.Exists(directory))
        {
            return 0;
        }

        var existing = await db.Scenes.Select(scene => scene.Slug).ToListAsync(cancellationToken);
        var folders = Directory.GetDirectories(directory)
            .Where(folder => !existing.Contains(Path.GetFileName(folder), StringComparer.Ordinal))
            .Order(StringComparer.Ordinal)
            .ToList();
        foreach (var folder in folders)
        {
            // All or nothing, so a run that failed can be repeated.
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            var scene = await AddSceneAsync(db, storage, publisher, folder, cancellationToken);
            await ChooseAsync(db, catalog, scene, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }

        return folders.Count;
    }

    private static async Task<Scene> AddSceneAsync(
        DreamyLearnDbContext db,
        IMediaStorage storage,
        ScenePublisher publisher,
        string folder,
        CancellationToken cancellationToken)
    {
        var slug = Path.GetFileName(folder);
        using var json = JsonDocument.Parse(await File.ReadAllTextAsync(Path.Combine(folder, "scene.json"), cancellationToken));
        var shipped = SceneContentRules.Read(json.RootElement) ?? throw new InvalidOperationException($"Scene '{slug}' is not valid.");
        var name = SceneJson.Read<SceneFile>(json.RootElement.GetRawText()).Name;

        foreach (var picture in SceneContentRules.Pictures(shipped))
        {
            // Read aloud in the Studio's editor: "bird (Forest)".
            var pictureName = $"{ArtImporter.NameFor(picture)} ({name.En})";
            await ArtImporter.ImportPictureAsync(db, storage, Path.Combine(folder, picture), MediaName(slug, picture), pictureName, cancellationToken);
        }

        var content = WithMediaNames(slug, shipped);
        var now = DateTimeOffset.UtcNow;
        var scene = new Scene
        {
            Id = Guid.CreateVersion7(),
            Slug = slug,
            NameJson = SceneJson.Write(name),
            DraftJson = SceneJson.Write(content),
            DraftUpdatedAt = now,
            CreatedAt = now,
        };
        db.Scenes.Add(scene);
        await db.SaveChangesAsync(cancellationToken);

        var pictures = await publisher.FindPicturesAsync(content, cancellationToken);
        await publisher.AddVersionAsync(scene, SceneMapper.ToFile(scene, content), pictures.Found, cancellationToken);
        return scene;
    }

    private static async Task ChooseAsync(DreamyLearnDbContext db, CatalogFile catalog, Scene scene, CancellationToken cancellationToken)
    {
        var islandSlugs = catalog.Islands
            .Where(island => island.Scene?.SceneId == scene.Slug)
            .Select(island => island.Id)
            .ToList();
        var lessonSlugs = catalog.Islands
            .SelectMany(island => island.Levels ?? [])
            .SelectMany(level => level.Lessons)
            .Where(lesson => lesson.Scene?.SceneId == scene.Slug)
            .Select(lesson => lesson.LessonId)
            .ToList();

        await db.Islands
            .Where(island => island.SceneId == null && islandSlugs.Contains(island.Slug))
            .ExecuteUpdateAsync(change => change.SetProperty(island => island.SceneId, scene.Id), cancellationToken);
        await db.Lessons
            .Where(lesson => lesson.SceneId == null && lessonSlugs.Contains(lesson.Slug))
            .ExecuteUpdateAsync(change => change.SetProperty(lesson => lesson.SceneId, scene.Id), cancellationToken);
    }

    // The media library is one folder, and every scene has a background.webp.
    private static string MediaName(string slug, string picture) => $"scene-{slug}-{picture}";

    private static SceneContent WithMediaNames(string slug, SceneContent content) => content with
    {
        Background = content.Background is { } background ? MediaName(slug, background) : null,
        Friends = content.Friends.Select(friend => friend with { Image = MediaName(slug, friend.Image) }).ToList(),
        Cheer = content.Cheer with { Crossing = content.Cheer.Crossing is { } crossing ? MediaName(slug, crossing) : null },
    };
}
