using System.Text.Json;
using System.Text.Json.Serialization;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Features.Scenes;

// What the Studio edits, as sceneDraftSchema in packages/lesson-schema/src/scene.ts describes it.
public sealed record SceneContent(
    int SchemaVersion,
    SceneOutfit Outfit,
    IReadOnlyList<SceneFriend> Friends,
    SceneCheer Cheer,
    string? Background = null);

public sealed record SceneOutfit(string Head, string Scarf, string Backpack);

public sealed record ScenePlace(double X, double Bottom, double Width);

public sealed record SceneFriend(
    string Id,
    string Image,
    ScenePlace Place,
    string Move,
    ScenePlace? PhonePlace = null,
    double Turn = 0,
    bool Flip = false);

public sealed record SceneCheer(string Kind, string? Crossing = null);

// The published scene.json.
public sealed record SceneFile(
    int SchemaVersion,
    string SceneId,
    LocalizedTextResponse Name,
    string Background,
    SceneOutfit Outfit,
    IReadOnlyList<SceneFriend> Friends,
    SceneCheer Cheer);

public sealed record SceneFileEntry(string Path, long Bytes);

public sealed record SceneFileList(IReadOnlyList<SceneFileEntry> Files);

public sealed record NewSceneRequest(LocalizedTextInput? Name, Guid? CopyOf);

public sealed record SceneDraftRequest(JsonElement Content, LocalizedTextInput? Name, DateTimeOffset? DraftUpdatedAt);

public sealed record PublishSceneRequest(DateTimeOffset? DraftUpdatedAt);

/// <param name="Kind"><c>island</c> or <c>lesson</c>.</param>
/// <param name="Id">The id of that island or lesson.</param>
/// <param name="Name">Its name, to show where a scene is used.</param>
public sealed record SceneUse(string Kind, Guid Id, LocalizedTextResponse Name);

// null takes the scene away; leaving the field out is a mistake.
public sealed record SceneChoiceRequest([property: JsonRequired] Guid? SceneId);

public sealed record SceneChoiceResponse(Guid? SceneId);

public sealed record StaffIslandResponse(Guid Id, string Slug, LocalizedTextResponse Name, string Status, Guid? SceneId);

public sealed record SceneListItem(
    Guid Id,
    string Slug,
    LocalizedTextResponse Name,
    string State,
    int? PublishedVersion,
    string? Background,
    string Head,
    IReadOnlyList<SceneUse> UsedBy);

public sealed record SceneVersionItem(int Version, DateTimeOffset PublishedAt);

public sealed record SceneResponse(
    Guid Id,
    string Slug,
    LocalizedTextResponse Name,
    string State,
    int? PublishedVersion,
    SceneContent Content,
    DateTimeOffset DraftUpdatedAt,
    IReadOnlyList<SceneVersionItem> Versions,
    IReadOnlyList<SceneUse> UsedBy);
