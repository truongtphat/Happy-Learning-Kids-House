using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Import;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Packs;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Languages;
using DreamyLearn.Api.Tests.Packs;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Import;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class SceneImporterTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private const string ForestIsland = "scene-import-forest";
    private const string SeaIsland = "scene-import-sea";
    private const string SeaLesson = "scene-import-lesson";

    private static readonly string _shipped = Path.Combine(RepositoryFolder.Root(), "content", "scenes");

    private readonly TempMediaRoot _root = new();

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    private static CatalogFile Catalog { get; } = new(
    [
        new CatalogFileIsland(ForestIsland, "live", [], new CatalogFileScene("forest")),
        new CatalogFileIsland(
            SeaIsland,
            "live",
            [new CatalogFileLevel("level", Title(), [new CatalogFileLesson(SeaLesson, 1, Title(), new CatalogFileScene("sea"))])]),
    ]);

    public async ValueTask InitializeAsync()
    {
        await RemoveAsync();
        await WithDatabaseAsync(db => CatalogImporter.ImportAsync(db, Catalog, _ => "{}", Token));
    }

    public async ValueTask DisposeAsync()
    {
        await RemoveAsync();
        _root.Dispose();
    }

    [Fact]
    public async Task TheFirstImportPublishesTheShippedScenesWhereTheyBelong()
    {
        Assert.Equal(Directory.GetDirectories(_shipped).Length, await ImportAsync(_shipped));

        Assert.Equal(("forest", null, "sea"), await ChosenAsync());
        Assert.Equal("bird (Forest)", await WithDatabaseAsync(db => db.MediaAssets.Where(asset => asset.R2Key == "media/image/scene-forest-bird.webp").Select(asset => asset.Name).SingleAsync(Token)));
        foreach (var folder in Directory.GetDirectories(_shipped))
        {
            var slug = Path.GetFileName(folder);
            var published = Path.Combine(_root.Path, "packs", "scenes", slug, "v1");
            var shipped = SceneJson.Read<SceneFile>(await File.ReadAllTextAsync(Path.Combine(folder, "scene.json"), Token));
            var file = SceneJson.Read<SceneFile>(await File.ReadAllTextAsync(Path.Combine(published, "scene.json"), Token));
            Assert.Equal((slug, shipped.Name, shipped.Outfit), (file.SceneId, file.Name, file.Outfit));
            Assert.Equal(shipped.Friends.Select(friend => friend.Place), file.Friends.Select(friend => friend.Place));
            Assert.Equal(await BytesAsync(folder, shipped.Background), await BytesAsync(published, file.Background));
            Assert.Equal(await BytesAsync(folder, shipped.Friends[0].Image), await BytesAsync(published, file.Friends[0].Image));
            Assert.All(SceneContentRules.Pictures(SceneMapper.ToContent(file)), picture => Assert.True(File.Exists(Path.Combine(published, picture))));
            var scene = await WithDatabaseAsync(db => db.Scenes.AsNoTracking().SingleAsync(scene => scene.Slug == slug, Token));
            Assert.Equal(SceneMapper.Published, SceneMapper.ToListItem(scene, SceneJson.Write(file), []).State);
        }
    }

    [Fact]
    public async Task ALaterImportLeavesTheStudiosChangesAlone()
    {
        await ImportAsync(_shipped);
        await WithDatabaseAsync(db => db.Islands
            .Where(island => island.Slug == ForestIsland)
            .ExecuteUpdateAsync(change => change.SetProperty(island => island.SceneId, (Guid?)null), Token));
        await WithDatabaseAsync(db => db.Scenes
            .Where(scene => scene.Slug == "sea")
            .ExecuteUpdateAsync(change => change.SetProperty(scene => scene.NameJson, """{"en":"Reef","vi":"Rạn san hô"}"""), Token));

        await WithDatabaseAsync(db => CatalogImporter.ImportAsync(db, Catalog, _ => "{}", Token));
        Assert.Equal(0, await ImportAsync(_shipped));

        Assert.Equal((null, null, "sea"), await ChosenAsync());
        Assert.Contains("Reef", await WithDatabaseAsync(db => db.Scenes.Where(scene => scene.Slug == "sea").Select(scene => scene.NameJson).SingleAsync(Token)));
        Assert.Equal(1, await WithDatabaseAsync(db => db.SceneVersions.CountAsync(version => db.Scenes.Any(scene => scene.Id == version.SceneId && scene.Slug == "sea"), Token)));
    }

    [Fact]
    public async Task ABrokenSceneLeavesNothingBehindAndCanBeImportedLater()
    {
        using var content = new TempMediaRoot();
        var folder = Directory.CreateDirectory(Path.Combine(content.Path, "forest")).FullName;
        File.Copy(Path.Combine(_shipped, "forest", "scene.json"), Path.Combine(folder, "scene.json"));

        await Assert.ThrowsAsync<FileNotFoundException>(() => ImportAsync(content.Path));

        Assert.False(await WithDatabaseAsync(db => db.Scenes.AnyAsync(scene => scene.Slug == "forest", Token)));
        await ImportAsync(_shipped);
        Assert.Equal(("forest", null, "sea"), await ChosenAsync());
    }

    private Task<int> ImportAsync(string directory) => WithDatabaseAsync(db =>
    {
        var storage = new LocalMediaStorage(_root.Path);
        return SceneImporter.ImportAsync(db, storage, new ScenePublisher(db, storage, new CatalogPublisher(db, storage)), Catalog, directory, Token);
    });

    private Task<(string? ForestIsland, string? SeaIsland, string? SeaLesson)> ChosenAsync() => WithDatabaseAsync(async db =>
    {
        var slugs = await db.Scenes.ToDictionaryAsync(scene => scene.Id, scene => scene.Slug, Token);
        var islands = await db.Islands.Where(island => island.SceneId != null).ToDictionaryAsync(island => island.Slug, island => slugs[island.SceneId!.Value], Token);
        var lesson = await db.Lessons.Where(lesson => lesson.Slug == SeaLesson).Select(lesson => lesson.SceneId).SingleAsync(Token);
        return (islands.GetValueOrDefault(ForestIsland), islands.GetValueOrDefault(SeaIsland), lesson is { } id ? slugs[id] : null);
    });

    // The database is shared, and other tests count pictures and islands.
    private Task<int> RemoveAsync() => WithDatabaseAsync(async db =>
    {
        string[] slugs = ["forest", "sea"];
        var token = CancellationToken.None;
        await db.LessonVersions.Where(version => db.Lessons.Any(lesson => lesson.Id == version.LessonId && lesson.Slug == SeaLesson)).ExecuteDeleteAsync(token);
        await db.Lessons.Where(lesson => lesson.Slug == SeaLesson).ExecuteDeleteAsync(token);
        await db.Levels.Where(level => db.Islands.Any(island => island.Id == level.IslandId && island.Slug.StartsWith("scene-import-"))).ExecuteDeleteAsync(token);
        await db.Islands.Where(island => island.Slug.StartsWith("scene-import-")).ExecuteDeleteAsync(token);
        await db.SceneVersions.Where(version => db.Scenes.Any(scene => scene.Id == version.SceneId && slugs.Contains(scene.Slug))).ExecuteDeleteAsync(token);
        await db.MediaAssets.Where(asset => asset.R2Key.StartsWith("media/image/scene-")).ExecuteDeleteAsync(token);
        return await db.Scenes.Where(scene => slugs.Contains(scene.Slug)).ExecuteDeleteAsync(token);
    });

    private static Task<byte[]> BytesAsync(string folder, string file) => File.ReadAllBytesAsync(Path.Combine(folder, file), Token);

    private static JsonElement Title() => JsonElement.Parse("""{"en":"Scene","vi":"Cảnh"}""");

    private Task<T> WithDatabaseAsync<T>(Func<DreamyLearnDbContext, Task<T>> action) => ApiTestClient.QueryDatabaseAsync(factory, action);
}
