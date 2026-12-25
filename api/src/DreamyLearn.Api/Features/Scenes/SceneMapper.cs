using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Features.Scenes;

public static class SceneMapper
{
    public const string Draft = "draft";
    public const string Published = "published";
    public const string Changed = "changed";
    public const string Archived = "archived";

    /// <param name="scene">The scene with its draft.</param>
    /// <param name="publishedJson">The content of its current version.</param>
    /// <param name="usedBy">The islands and lessons that show it.</param>
    public static SceneListItem ToListItem(Scene scene, string? publishedJson, IReadOnlyList<SceneUse> usedBy)
    {
        var content = SceneJson.Read<SceneContent>(scene.DraftJson);
        return new SceneListItem(
            scene.Id,
            scene.Slug,
            NameOf(scene),
            StateOf(scene, publishedJson),
            scene.CurrentPublishedVersion,
            content.Background,
            content.Outfit.Head,
            usedBy);
    }

    public static SceneResponse ToResponse(
        Scene scene,
        string? publishedJson,
        IReadOnlyList<SceneVersionItem> versions,
        IReadOnlyList<SceneUse> usedBy) => new(
        scene.Id,
        scene.Slug,
        NameOf(scene),
        StateOf(scene, publishedJson),
        scene.CurrentPublishedVersion,
        SceneJson.Read<SceneContent>(scene.DraftJson),
        scene.DraftUpdatedAt,
        versions,
        usedBy);

    public static SceneFile ToFile(Scene scene, SceneContent content) => new(
        content.SchemaVersion,
        scene.Slug,
        NameOf(scene),
        content.Background ?? throw new InvalidOperationException("A scene without background cannot be published."),
        content.Outfit,
        content.Friends,
        content.Cheer);

    public static SceneContent ToContent(SceneFile file) =>
        new(file.SchemaVersion, file.Outfit, file.Friends, file.Cheer, file.Background);

    public static LocalizedTextResponse NameOf(Scene scene) => LocalizedTextJson.Parse(scene.NameJson, $"scene {scene.Id}");

    private static string StateOf(Scene scene, string? publishedJson)
    {
        if (scene.Archived)
        {
            return Archived;
        }

        if (publishedJson is null)
        {
            return Draft;
        }

        // The database orders JSON its own way, so both sides are written again before they are compared.
        var published = SceneJson.Read<SceneFile>(publishedJson);
        var isSame = published.Name == NameOf(scene)
            && SceneJson.Write(ToContent(published)) == SceneJson.Write(SceneJson.Read<SceneContent>(scene.DraftJson));
        return isSame ? Published : Changed;
    }
}
