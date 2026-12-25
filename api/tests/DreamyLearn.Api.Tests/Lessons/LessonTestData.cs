using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Lessons;

public static class LessonTestData
{
    public const string IslandSlug = "stories";

    public static async Task<Guid> SeedLessonAsync(PostgresApiFactory factory)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();

        var lessonId = Guid.NewGuid();
        var level = await AddLevelAsync(db);
        db.Lessons.Add(new Lesson
        {
            Id = lessonId,
            LevelId = level.Id,
            Slug = $"lesson-{Guid.NewGuid():N}",
            Sort = 1,
            TitleJson = "{\"en\":\"Counting\",\"vi\":\"Dem\"}",
        });
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return lessonId;
    }

    /// <summary>A new level on an island that lessons may name.</summary>
    public static async Task<Level> AddLevelAsync(DreamyLearnDbContext db, string? contentLanguage = null)
    {
        var island = await db.Islands.FirstOrDefaultAsync(candidate => candidate.Slug == IslandSlug, TestContext.Current.CancellationToken);
        if (island is null)
        {
            island = new Island
            {
                Id = Guid.NewGuid(),
                Slug = IslandSlug,
                Sort = 1,
                Color = "#8FBFA8",
                NameJson = "{\"en\":\"Test island\",\"vi\":\"Dao thu\"}",
                Status = IslandStatus.Live,
            };
            db.Islands.Add(island);
        }

        var level = new Level
        {
            Id = Guid.NewGuid(),
            IslandId = island.Id,
            Sort = await db.Levels.CountAsync(candidate => candidate.IslandId == island.Id, TestContext.Current.CancellationToken),
            TitleJson = "{\"en\":\"Level\",\"vi\":\"Cấp\"}",
            ContentLanguage = contentLanguage,
        };
        db.Levels.Add(level);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
        return level;
    }

    public static async Task<int?> CurrentPublishedVersionAsync(PostgresApiFactory factory, Guid lessonId)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var lesson = await db.Lessons.AsNoTracking().FirstAsync(candidate => candidate.Id == lessonId, TestContext.Current.CancellationToken);

        return lesson.CurrentPublishedVersion;
    }
}
