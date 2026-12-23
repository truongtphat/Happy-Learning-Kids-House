using System.Text.Json;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Catalog;

public static class CatalogMapper
{
    private const int CatalogSchemaVersion = 1;

    public static CatalogResponse ToResponse(IEnumerable<Island> islands)
    {
        var islandResponses = islands
            .OrderBy(island => island.Sort)
            .Select(ToIslandResponse)
            .ToList();

        return new CatalogResponse(CatalogSchemaVersion, islandResponses);
    }

    private static CatalogIslandResponse ToIslandResponse(Island island)
    {
        if (island.Status == IslandStatus.ComingSoon)
        {
            return new CatalogIslandResponse(island.Slug, "coming_soon", []);
        }

        var levels = island.Levels
            .OrderBy(level => level.Sort)
            .Select(ToLevelResponse)
            .Where(level => level is not null)
            .Select(level => level!)
            .ToList();

        return new CatalogIslandResponse(island.Slug, "live", levels);
    }

    private static CatalogLevelResponse? ToLevelResponse(Level level)
    {
        var lessons = level.Lessons
            .Where(lesson => lesson.CurrentPublishedVersion is not null)
            .OrderBy(lesson => lesson.Sort)
            .Select(lesson => new CatalogLessonResponse(
                lesson.Slug,
                lesson.CurrentPublishedVersion!.Value,
                ParseLocalizedText(lesson.TitleJson, lesson.Id)))
            .ToList();

        if (lessons.Count == 0)
        {
            return null;
        }

        return new CatalogLevelResponse(
            level.Id.ToString("N"),
            ParseLocalizedText(level.TitleJson, level.Id),
            lessons,
            level.ContentLanguage);
    }

    private static LocalizedTextResponse ParseLocalizedText(string json, Guid entityId)
    {
        try
        {
            var text = JsonSerializer.Deserialize<LocalizedTextResponse>(json, _jsonOptions);
            return text ?? throw new InvalidOperationException($"Title of entity {entityId} is empty.");
        }
        catch (JsonException exception)
        {
            throw new InvalidOperationException($"Title of entity {entityId} is not valid JSON.", exception);
        }
    }

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);
}
