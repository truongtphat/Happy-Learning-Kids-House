namespace DreamyLearn.Api.Features.Catalog;

public sealed record LocalizedTextResponse(string En, string Vi);

public sealed record CatalogLessonResponse(string LessonId, int Version, LocalizedTextResponse Title);

public sealed record CatalogLevelResponse(
    string Id,
    LocalizedTextResponse Title,
    IReadOnlyList<CatalogLessonResponse> Lessons);

public sealed record CatalogIslandResponse(
    string Id,
    string Status,
    IReadOnlyList<CatalogLevelResponse> Levels);

public sealed record CatalogResponse(int SchemaVersion, IReadOnlyList<CatalogIslandResponse> Islands);
