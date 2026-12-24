using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Curriculum;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Import;

public sealed record ImportSummary(int Islands, int Levels, int Lessons);

// Loads the authored catalog and lesson JSON into the database; safe to run again (upsert by slug).
public static class CatalogImporter
{
    public const string Command = "import-catalog";

    private sealed record IslandLook(string Color, string En, string Vi);

    // Same names as the kids app shows (`islands` in its locale files).
    private static readonly Dictionary<string, IslandLook> _islandLooks = new()
    {
        ["language"] = new("#7FA6C4", "Language", "Ngôn ngữ"),
        ["math"] = new("#D2B26E", "Math", "Toán"),
        ["science"] = new("#8FB48D", "Science", "Khoa học"),
        ["logic"] = new("#A99CC8", "Logic", "Tư duy"),
        ["stories"] = new("#CF9E91", "Stories", "Truyện"),
    };

    private const string FallbackColor = "#7FA6C4";

    public static async Task<ImportSummary> ImportAsync(
        DreamyLearnDbContext db,
        CatalogFile catalog,
        Func<string, string> readLessonJson,
        CancellationToken cancellationToken)
    {
        EnsureLessonSlugsAreUnique(catalog);

        var islandCount = 0;
        var levelCount = 0;
        var lessonCount = 0;

        for (var islandIndex = 0; islandIndex < catalog.Islands.Count; islandIndex++)
        {
            var source = catalog.Islands[islandIndex];
            var island = await UpsertIslandAsync(db, source, islandIndex, cancellationToken);
            islandCount++;

            var levels = source.Levels ?? [];
            for (var levelIndex = 0; levelIndex < levels.Count; levelIndex++)
            {
                var level = await UpsertLevelAsync(db, island, levels[levelIndex], levelIndex, cancellationToken);
                levelCount++;

                for (var lessonIndex = 0; lessonIndex < levels[levelIndex].Lessons.Count; lessonIndex++)
                {
                    await UpsertLessonAsync(db, level, levels[levelIndex].Lessons[lessonIndex], lessonIndex, readLessonJson, cancellationToken);
                    lessonCount++;
                }
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        return new ImportSummary(islandCount, levelCount, lessonCount);
    }

    public static void EnsureLessonSlugsAreUnique(CatalogFile catalog)
    {
        var duplicate = catalog.Islands
            .SelectMany(island => island.Levels ?? [])
            .SelectMany(level => level.Lessons)
            .GroupBy(lesson => lesson.LessonId)
            .FirstOrDefault(group => group.Count() > 1);

        if (duplicate is not null)
        {
            throw new InvalidOperationException($"Lesson id '{duplicate.Key}' appears more than once; sync identifies lessons by slug.");
        }
    }

    private static async Task<Island> UpsertIslandAsync(
        DreamyLearnDbContext db,
        CatalogFileIsland source,
        int sort,
        CancellationToken cancellationToken)
    {
        var island = await db.Islands.FirstOrDefaultAsync(existing => existing.Slug == source.Id, cancellationToken);
        var status = source.Status == "live" ? IslandStatus.Live : IslandStatus.ComingSoon;
        var look = _islandLooks.GetValueOrDefault(source.Id) ?? new IslandLook(FallbackColor, source.Id, source.Id);
        var nameJson = JsonSerializer.Serialize(new { en = look.En, vi = look.Vi });

        if (island is null)
        {
            island = new Island { Id = Guid.NewGuid(), Slug = source.Id, Sort = sort, Color = look.Color, NameJson = nameJson, Status = status };
            db.Islands.Add(island);
        }
        else
        {
            island.Sort = sort;
            island.Color = look.Color;
            island.NameJson = nameJson;
            island.Status = status;
        }

        return island;
    }

    private static async Task<Level> UpsertLevelAsync(
        DreamyLearnDbContext db,
        Island island,
        CatalogFileLevel source,
        int sort,
        CancellationToken cancellationToken)
    {
        var level = island.Id == Guid.Empty
            ? null
            : await db.Levels.FirstOrDefaultAsync(existing => existing.IslandId == island.Id && existing.Sort == sort, cancellationToken);

        if (level is null)
        {
            level = new Level { Id = Guid.NewGuid(), IslandId = island.Id, Sort = sort, TitleJson = source.Title.GetRawText() };
            db.Levels.Add(level);
        }
        else
        {
            level.TitleJson = source.Title.GetRawText();
        }

        level.ContentLanguage = source.ContentLanguage;

        return level;
    }

    private static async Task UpsertLessonAsync(
        DreamyLearnDbContext db,
        Level level,
        CatalogFileLesson source,
        int sort,
        Func<string, string> readLessonJson,
        CancellationToken cancellationToken)
    {
        var lesson = await db.Lessons
            .Include(existing => existing.Versions)
            .FirstOrDefaultAsync(existing => existing.Slug == source.LessonId, cancellationToken);
        if (lesson is not null && lesson.LevelId != level.Id)
        {
            throw new InvalidOperationException($"Lesson '{source.LessonId}' already exists in another level; the import never moves a lesson.");
        }

        if (lesson is null)
        {
            lesson = new Lesson { Id = Guid.NewGuid(), LevelId = level.Id, Slug = source.LessonId, Sort = sort, TitleJson = source.Title.GetRawText() };
            db.Lessons.Add(lesson);
        }
        else
        {
            lesson.Sort = sort;
            lesson.TitleJson = source.Title.GetRawText();
        }

        var contentJson = readLessonJson(source.LessonId);
        var version = lesson.Versions.FirstOrDefault(existing => existing.Version == source.Version);
        if (version is null)
        {
            db.LessonVersions.Add(new LessonVersion
            {
                Id = Guid.NewGuid(),
                LessonId = lesson.Id,
                Version = source.Version,
                ContentJson = contentJson,
                Status = LessonVersionStatus.Published,
                PublishedAt = DateTimeOffset.UtcNow,
            });
        }
        else
        {
            version.ContentJson = contentJson;
        }

        lesson.CurrentPublishedVersion = source.Version;
        await LessonCurriculumSync.SyncAsync(db, lesson.Id, contentJson, cancellationToken);
    }
}
