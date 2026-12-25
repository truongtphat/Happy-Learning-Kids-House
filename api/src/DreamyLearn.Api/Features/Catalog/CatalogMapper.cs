using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Features.Catalog;

public static class CatalogMapper
{
    private const int CatalogSchemaVersion = 1;

    /// <param name="islands">Islands with their levels and lessons.</param>
    /// <param name="scenes">The current version of every published scene.</param>
    public static CatalogResponse ToResponse(IEnumerable<Island> islands, IReadOnlyDictionary<Guid, CatalogSceneResponse> scenes)
    {
        var islandResponses = islands
            .OrderBy(island => island.Sort)
            .Select(island => ToIslandResponse(island, scenes))
            .ToList();

        return new CatalogResponse(CatalogSchemaVersion, islandResponses);
    }

    private static CatalogIslandResponse ToIslandResponse(Island island, IReadOnlyDictionary<Guid, CatalogSceneResponse> scenes)
    {
        var scene = SceneOf(island.SceneId, scenes);
        if (island.Status == IslandStatus.ComingSoon)
        {
            return new CatalogIslandResponse(island.Slug, "coming_soon", [], scene);
        }

        var levels = island.Levels
            .OrderBy(level => level.Sort)
            .Select(level => ToLevelResponse(level, scenes))
            .Where(level => level is not null)
            .Select(level => level!)
            .ToList();

        return new CatalogIslandResponse(island.Slug, "live", levels, scene);
    }

    private static CatalogLevelResponse? ToLevelResponse(Level level, IReadOnlyDictionary<Guid, CatalogSceneResponse> scenes)
    {
        var lessons = level.Lessons
            .Where(lesson => lesson.CurrentPublishedVersion is not null)
            .OrderBy(lesson => lesson.Sort)
            .Select(lesson => new CatalogLessonResponse(
                lesson.Slug,
                lesson.CurrentPublishedVersion!.Value,
                LocalizedTextJson.Parse(lesson.TitleJson, $"lesson {lesson.Id}"),
                SceneOf(lesson.SceneId, scenes)))
            .ToList();

        if (lessons.Count == 0)
        {
            return null;
        }

        return new CatalogLevelResponse(
            level.Id.ToString("N"),
            LocalizedTextJson.Parse(level.TitleJson, $"level {level.Id}"),
            lessons,
            level.ContentLanguage);
    }

    private static CatalogSceneResponse? SceneOf(Guid? sceneId, IReadOnlyDictionary<Guid, CatalogSceneResponse> scenes) =>
        sceneId is { } id ? scenes.GetValueOrDefault(id) : null;
}
