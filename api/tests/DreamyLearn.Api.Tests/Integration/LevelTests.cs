using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LevelTests(PostgresApiFactory factory)
{
    private const string LevelsPath = "/staff/levels";
    private const string LessonsPath = "/staff/lessons";
    private const int AtOnce = Attack.CallsAtOnce;

    private static readonly object _title = new { en = "New level", vi = "Cấp mới" };

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task NewLevelsGoToTheEndAlsoAtTheSameMoment()
    {
        var islandId = await SeedIslandAsync();
        using var admin = await ClientAsync(StaffRole.Admin);

        var answers = await Attack.AtOnceAsync(() => admin.PostAsJsonAsync(LevelsPath, new { islandId, title = _title, contentLanguage = "vi" }, Token), AtOnce);

        Assert.All(answers, answer => Assert.Equal(HttpStatusCode.Created, answer));
        var levels = await LevelsAsync(islandId);
        Assert.Equal(Enumerable.Range(0, AtOnce), levels.Select(level => level.Sort));
        Assert.All(levels, level => Assert.Equal("vi", level.ContentLanguage));
    }

    [Theory]
    [InlineData("", null, "invalid_title")]
    [InlineData("Visit www.example.com", null, "invalid_title")]
    [InlineData("Level", "fr", "invalid_language")]
    public async Task RefusesABadLevel(string name, string? contentLanguage, string code)
    {
        var islandId = await SeedIslandAsync();
        using var admin = await ClientAsync(StaffRole.Admin);

        using var response = await admin.PostAsJsonAsync(LevelsPath, new { islandId, title = new { en = name, vi = "Cấp" }, contentLanguage }, Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal([code], await ApiTestClient.ErrorCodesAsync(response));
        Assert.Empty(await LevelsAsync(islandId));
    }

    [Fact]
    public async Task AnUnknownIslandIsNotFound()
    {
        using var admin = await ClientAsync(StaffRole.Admin);

        using var created = await admin.PostAsJsonAsync(LevelsPath, new { islandId = Guid.NewGuid(), title = _title }, Token);
        using var ordered = await OrderAsync(admin, Guid.NewGuid(), []);

        Assert.Equal(HttpStatusCode.NotFound, created.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, ordered.StatusCode);
    }

    [Fact]
    public async Task EmptyLevelsChangePlacesAndLevelsWithLessonsStay()
    {
        var islandId = await SeedIslandAsync();
        using var admin = await ClientAsync(StaffRole.Admin);
        for (var count = 0; count < 3; count++)
        {
            using var created = await admin.PostAsJsonAsync(LevelsPath, new { islandId, title = _title }, Token);
        }

        var ids = (await LevelsAsync(islandId)).ConvertAll(level => level.Id);
        using var lesson = await admin.PostAsJsonAsync(LessonsPath, new { levelId = ids[0], title = _title }, Token);
        Assert.Equal(HttpStatusCode.Created, lesson.StatusCode);

        using var swapped = await OrderAsync(admin, islandId, [ids[0], ids[2], ids[1]]);
        using var withLesson = await OrderAsync(admin, islandId, [ids[2], ids[0], ids[1]]);
        using var twice = await OrderAsync(admin, islandId, [ids[0], ids[1], ids[1]]);
        using var tooFew = await OrderAsync(admin, islandId, [ids[0]]);

        Assert.Equal(HttpStatusCode.NoContent, swapped.StatusCode);
        Assert.Equal(["level_has_lessons"], await ApiTestClient.ErrorCodesAsync(withLesson));
        Assert.Equal(["level_order_mismatch"], await ApiTestClient.ErrorCodesAsync(twice));
        Assert.Equal(["level_order_mismatch"], await ApiTestClient.ErrorCodesAsync(tooFew));
        Assert.Equal([ids[0], ids[2], ids[1]], (await LevelsAsync(islandId)).Select(level => level.Id));
    }

    [Fact]
    public async Task ALessonCanStartWithItsOwnNameAndContent()
    {
        var level = await ApiTestClient.QueryDatabaseAsync(factory, db => LessonTestData.AddLevelAsync(db, "vi"));
        using var author = await ClientAsync(StaffRole.Author);
        var slug = $"own-{Guid.NewGuid():N}";
        var content = JsonNode.Parse("""{"objective":{"en":"Own words","vi":"Lời riêng"}}""");

        using var created = await author.PostAsJsonAsync(LessonsPath, new { levelId = level.Id, title = _title, slug, content }, Token);
        using var elsewhere = await author.PostAsJsonAsync(LessonsPath, new { levelId = level.Id, title = _title, slug = $"{slug}-2", content = new { island = "math" } }, Token);
        using var unknown = await author.PostAsJsonAsync(LessonsPath, new { levelId = level.Id, title = _title, slug = $"{slug}-3", content = new { script = "x" } }, Token);

        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var lesson = await ApiTestClient.ReadAsync<LessonDetailResponse>(created);
        var stored = (await LessonTestClient.ReadAsync(author, lesson.Id)).Content;
        Assert.Equal(slug, lesson.Slug);
        Assert.Equal((slug, "vi", "Own words"), (stored.GetProperty("lessonId").GetString(), stored.GetProperty("contentLanguage").GetString(), stored.GetProperty("objective").GetProperty("en").GetString()));
        Assert.Equal(["lesson_place_mismatch"], await ApiTestClient.ErrorCodesAsync(elsewhere));
        Assert.Equal(["invalid_content"], await ApiTestClient.ErrorCodesAsync(unknown));
    }

    [Fact]
    [Trait(Attack.Number, "D9")]
    public async Task ANameIsNeverUsedAgain()
    {
        var levelId = await ApiTestClient.QueryDatabaseAsync(factory, async db => (await LessonTestData.AddLevelAsync(db)).Id);
        using var author = await ClientAsync(StaffRole.Author);
        var slug = $"kept-{Guid.NewGuid():N}";

        var answers = await Attack.AtOnceAsync(() => author.PostAsJsonAsync(LessonsPath, new { levelId, title = _title, slug }, Token), AtOnce);
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.LessonVersions
            .Where(version => db.Lessons.Any(lesson => lesson.Id == version.LessonId && lesson.Slug == slug))
            .ExecuteUpdateAsync(setters => setters.SetProperty(version => version.Status, LessonVersionStatus.Archived), Token));
        using var afterArchiving = await author.PostAsJsonAsync(LessonsPath, new { levelId, title = _title, slug }, Token);

        Assert.Single(answers, HttpStatusCode.Created);
        Assert.Equal(AtOnce - 1, answers.Count(answer => answer == HttpStatusCode.Conflict));
        Assert.Equal(["slug_taken"], await ApiTestClient.ErrorCodesAsync(afterArchiving));
        foreach (var impossible in new[] { "catalog", "scenes", "Upper", "a--b", "../x", "a b", new string('a', 61), "" })
        {
            using var refused = await author.PostAsJsonAsync(LessonsPath, new { levelId, title = _title, slug = impossible }, Token);
            Assert.Equal(["invalid_slug"], await ApiTestClient.ErrorCodesAsync(refused));
        }
    }

    private async Task<Guid> SeedIslandAsync()
    {
        var island = new Island
        {
            Id = Guid.NewGuid(),
            Slug = $"levels-{Guid.NewGuid():N}",
            Sort = 60,
            Color = "#8FBFA8",
            NameJson = "{\"en\":\"Island\",\"vi\":\"Đảo\"}",
            Status = IslandStatus.Live,
        };
        await ApiTestClient.QueryDatabaseAsync(factory, db =>
        {
            db.Add(island);
            return db.SaveChangesAsync(Token);
        });
        return island.Id;
    }

    private async Task<HttpClient> ClientAsync(StaffRole role) =>
        await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, role));

    private Task<List<Level>> LevelsAsync(Guid islandId) => ApiTestClient.QueryDatabaseAsync(factory, db =>
        db.Levels.AsNoTracking().Where(level => level.IslandId == islandId).OrderBy(level => level.Sort).ToListAsync(Token));

    private static Task<HttpResponseMessage> OrderAsync(HttpClient client, Guid islandId, Guid[] levelIds) =>
        client.PutAsJsonAsync($"/staff/islands/{islandId}/levels/order", new { levelIds }, Token);
}
