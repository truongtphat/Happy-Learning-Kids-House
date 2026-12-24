using System.Net;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Lessons;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LessonListTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task ListShowsWhereALessonBelongsAndWhoWroteTheLatestVersion()
    {
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, author);

        var untouched = await FindLessonAsync(client, lessonId);
        Assert.Null(untouched.LatestVersion);
        Assert.Null(untouched.LatestAuthorId);
        Assert.Equal("Test island", untouched.IslandName.En);
        Assert.Equal("Dao thu", untouched.IslandName.Vi);
        Assert.Equal("Level 1", untouched.LevelTitle.En);
        Assert.StartsWith("lesson-island-", untouched.IslandSlug, StringComparison.Ordinal);

        using var created = await client.PostAsync($"/staff/lessons/{lessonId}/versions", null, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var version = await ApiTestClient.ReadAsync<LessonVersionResponse>(created);

        var drafted = await FindLessonAsync(client, lessonId);
        Assert.NotNull(drafted.LatestAuthorId);
        Assert.Equal(version.AuthorId, drafted.LatestAuthorId);
    }

    [Fact]
    public async Task ListFollowsIslandLevelAndLessonOrder()
    {
        // Slugs run against the intended order, so ordering by slug would fail.
        var firstIsland = await SeedIslandAsync(sort: -2, "z");
        var secondIsland = await SeedIslandAsync(sort: -1, "a");
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, author);

        var lessons = await ListAsync(client);

        var seeded = lessons.Where(lesson => lesson.IslandSlug == firstIsland || lesson.IslandSlug == secondIsland);
        Assert.Equal(
            [(firstIsland, 1, 1), (firstIsland, 1, 2), (firstIsland, 2, 1), (firstIsland, 2, 2),
             (secondIsland, 1, 1), (secondIsland, 1, 2), (secondIsland, 2, 1), (secondIsland, 2, 2)],
            seeded.Select(lesson => (lesson.IslandSlug, lesson.LevelSort, lesson.LessonSort)));
    }

    private async Task<string> SeedIslandAsync(int sort, string slugPrefix)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var island = new Island
        {
            Id = Guid.NewGuid(),
            Slug = $"{slugPrefix}-{Guid.NewGuid():N}",
            Sort = sort,
            Color = "#8FBFA8",
            NameJson = "{\"en\":\"Island\",\"vi\":\"Dao\"}",
            Status = IslandStatus.Live,
        };
        db.Islands.Add(island);
        foreach (var levelSort in new[] { 2, 1 })
        {
            var level = new Level { Id = Guid.NewGuid(), IslandId = island.Id, Sort = levelSort, TitleJson = "{\"en\":\"Level\",\"vi\":\"Cap\"}" };
            db.Levels.Add(level);
            foreach (var lessonSort in new[] { 1, 2 })
            {
                db.Lessons.Add(new Lesson
                {
                    Id = Guid.NewGuid(),
                    LevelId = level.Id,
                    Slug = $"{(lessonSort == 1 ? "z" : "a")}-{Guid.NewGuid():N}",
                    Sort = lessonSort,
                    TitleJson = "{\"en\":\"Lesson\",\"vi\":\"Bai\"}",
                });
            }
        }

        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
        return island.Slug;
    }

    private static async Task<LessonListItemResponse> FindLessonAsync(HttpClient client, Guid lessonId) =>
        Assert.Single(await ListAsync(client), lesson => lesson.Id == lessonId);

    private static async Task<List<LessonListItemResponse>> ListAsync(HttpClient client)
    {
        using var response = await client.GetAsync("/staff/lessons", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return [.. (await ApiTestClient.ReadAsync<LessonListResponse>(response)).Lessons];
    }
}
