using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Lessons;

public static class LessonTestData
{
    public static async Task<Guid> SeedLessonAsync(PostgresApiFactory factory)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();

        var islandId = Guid.NewGuid();
        var levelId = Guid.NewGuid();
        var lessonId = Guid.NewGuid();
        db.Islands.Add(new Island
        {
            Id = islandId,
            Slug = $"lesson-island-{Guid.NewGuid():N}",
            Sort = 1,
            Color = "#8FBFA8",
            NameJson = "{\"en\":\"Test island\",\"vi\":\"Dao thu\"}",
            Status = IslandStatus.Live,
        });
        db.Levels.Add(new Level
        {
            Id = levelId,
            IslandId = islandId,
            Sort = 1,
            TitleJson = "{\"en\":\"Level 1\",\"vi\":\"Cap 1\"}",
        });
        db.Lessons.Add(new Lesson
        {
            Id = lessonId,
            LevelId = levelId,
            Slug = $"lesson-{Guid.NewGuid():N}",
            Sort = 1,
            TitleJson = "{\"en\":\"Counting\",\"vi\":\"Dem\"}",
        });
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return lessonId;
    }

    public static async Task<int?> CurrentPublishedVersionAsync(PostgresApiFactory factory, Guid lessonId)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var lesson = await db.Lessons.AsNoTracking().FirstAsync(candidate => candidate.Id == lessonId, TestContext.Current.CancellationToken);

        return lesson.CurrentPublishedVersion;
    }
}
