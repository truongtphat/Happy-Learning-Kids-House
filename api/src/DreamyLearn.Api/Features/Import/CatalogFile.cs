using System.Text.Json;
using System.Text.Json.Serialization;

namespace DreamyLearn.Api.Features.Import;

public sealed record CatalogFile(
    [property: JsonPropertyName("islands")] IReadOnlyList<CatalogFileIsland> Islands);

public sealed record CatalogFileIsland(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("status")] string Status,
    [property: JsonPropertyName("levels")] IReadOnlyList<CatalogFileLevel>? Levels,
    [property: JsonPropertyName("scene")] CatalogFileScene? Scene = null);

public sealed record CatalogFileLevel(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("title")] JsonElement Title,
    [property: JsonPropertyName("lessons")] IReadOnlyList<CatalogFileLesson> Lessons,
    [property: JsonPropertyName("contentLanguage")] string? ContentLanguage = null);

public sealed record CatalogFileLesson(
    [property: JsonPropertyName("lessonId")] string LessonId,
    [property: JsonPropertyName("version")] int Version,
    [property: JsonPropertyName("title")] JsonElement Title,
    [property: JsonPropertyName("scene")] CatalogFileScene? Scene = null);

public sealed record CatalogFileScene([property: JsonPropertyName("sceneId")] string SceneId);
