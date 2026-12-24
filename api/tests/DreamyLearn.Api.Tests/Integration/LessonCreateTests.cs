using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Import;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LessonCreateTests(PostgresApiFactory factory)
{
    private const string LessonsPath = "/staff/lessons";
    private const int AtOnce = 5;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Theory]
    [InlineData(StaffRole.Author, "vi")]
    [InlineData(StaffRole.Admin, null)]
    public async Task ALessonStartsAsADraftOfItsCreatorAtTheEndOfItsLevel(StaffRole role, string? language)
    {
        var level = await SeedLevelAsync(language);
        var staff = await StaffTestAccounts.SeedAsync(factory, role);
        using var client = await StaffTestAccounts.SignInAsync(factory, staff);
        var title = $"First {Guid.NewGuid():N}";

        var first = await CreateAsync(client, level.Id, title);
        var second = await CreateAsync(client, level.Id, title);

        Assert.Equal(title, first.Title.En);
        Assert.Equal(language, first.ContentLanguage);
        Assert.Null(first.CurrentPublishedVersion);
        var version = Assert.Single(first.Versions);
        Assert.Equal((1, "draft", staff.Id), (version.Version, version.Status, version.AuthorId));
        Assert.Equal($"{first.Slug}-2", second.Slug);
        Assert.Equal([0, 1], await ApiTestClient.QueryDatabaseAsync(factory, db => db.Lessons
            .Where(lesson => lesson.LevelId == level.Id).OrderBy(lesson => lesson.Sort).Select(lesson => lesson.Sort).ToListAsync(Token)));

        var content = (await ReadVersionAsync(client, first.Id)).Content;
        Assert.Equal(first.Slug, content.GetProperty("lessonId").GetString());
        Assert.Equal(level.IslandSlug, content.GetProperty("island").GetString());
        Assert.Equal(1, content.GetProperty("level").GetInt32());
        Assert.Equal(language, content.TryGetProperty("contentLanguage", out var taught) ? taught.GetString() : null);
    }

    [Fact]
    public async Task OnlyAuthorsAndAdminsCreateLessons()
    {
        var level = await SeedLevelAsync("vi");
        using var reviewer = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer));
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        using var nobody = ApiTestClient.CreateAnonymousClient(factory);

        Assert.Equal(HttpStatusCode.Forbidden, await StatusAsync(reviewer, level.Id));
        Assert.Equal(HttpStatusCode.Forbidden, await StatusAsync(parent, level.Id));
        Assert.Equal(HttpStatusCode.Unauthorized, await StatusAsync(device, level.Id));
        Assert.Equal(HttpStatusCode.Unauthorized, await StatusAsync(nobody, level.Id));
        Assert.Equal(0, await ApiTestClient.QueryDatabaseAsync(factory, db => db.Lessons.CountAsync(lesson => lesson.LevelId == level.Id, Token)));
    }

    [Theory]
    [InlineData("", "Tên")]
    [InlineData("Name", " ")]
    [InlineData("<b>Name", "Tên")]
    [InlineData("Two\nlines", "Tên")]
    [InlineData("123456789 123456789 123456789 123456789 123456789 123456789 123456789 123456789 1", "Tên")]
    [InlineData("Name", null)]
    public async Task RefusesABadTitle(string en, string? vi)
    {
        var level = await SeedLevelAsync(null);
        using var author = await AuthorAsync();

        using var response = await author.PostAsJsonAsync(LessonsPath, new { levelId = level.Id, title = new { en, vi } }, Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["invalid_title"], await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task AnUnknownLevelIsNotFound()
    {
        using var author = await AuthorAsync();

        Assert.Equal(HttpStatusCode.NotFound, await StatusAsync(author, Guid.NewGuid()));
    }

    [Fact]
    public async Task LessonsWithTheSameTitleAtTheSameMomentAllGetTheirOwnName()
    {
        var level = await SeedLevelAsync(null);
        using var author = await AuthorAsync();
        var title = $"Together {Guid.NewGuid():N}";

        var answers = await Attack.AtOnceAsync(() => PostAsync(author, level.Id, title), AtOnce);

        Assert.All(answers, answer => Assert.Equal(HttpStatusCode.Created, answer));
        var names = await ApiTestClient.QueryDatabaseAsync(factory, db => db.Lessons
            .Where(lesson => lesson.LevelId == level.Id).Select(lesson => lesson.Slug).ToListAsync(Token));
        Assert.Equal(AtOnce, names.Distinct().Count());
    }

    [Fact]
    public async Task ADraftCannotLeaveItsLevel()
    {
        var level = await SeedLevelAsync("vi");
        using var author = await AuthorAsync();
        var lesson = await CreateAsync(author, level.Id, "Stays here");

        using var moved = await SaveAsync(author, lesson.Id, new { lessonId = lesson.Slug, island = level.IslandSlug, level = 1, contentLanguage = "en" });

        Assert.Equal(HttpStatusCode.BadRequest, moved.StatusCode);
        Assert.Equal(["lesson_place_mismatch"], await ApiTestClient.ErrorCodesAsync(moved));
        Assert.Equal("vi", (await ReadVersionAsync(author, lesson.Id)).Content.GetProperty("contentLanguage").GetString());
    }

    [Fact]
    public async Task ADraftThatNoLongerFitsIsNeitherSentNorPublished()
    {
        var level = await SeedLevelAsync("vi");
        using var author = await AuthorAsync();
        using var reviewer = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer));
        var toSend = await CreateAsync(author, level.Id, "To send");
        var toPublish = await CreateAsync(author, level.Id, "To publish");
        using var sent = await MoveAsync(author, toPublish.Id, "in_review");
        Assert.Equal(HttpStatusCode.OK, sent.StatusCode);
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.Levels
            .Where(candidate => candidate.Id == level.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(candidate => candidate.ContentLanguage, (string?)null), Token));

        using var refusedSend = await MoveAsync(author, toSend.Id, "in_review");
        using var refusedPublish = await MoveAsync(reviewer, toPublish.Id, "published");

        Assert.Equal(["lesson_place_mismatch"], await ApiTestClient.ErrorCodesAsync(refusedSend));
        Assert.Equal(["lesson_place_mismatch"], await ApiTestClient.ErrorCodesAsync(refusedPublish));
    }

    [Fact]
    public async Task ANewLessonReachesTheCatalogOnlyWhenPublished()
    {
        using var root = new TempMediaRoot();
        using var app = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        var level = await SeedLevelAsync("vi");
        using var author = await AuthorAsync(app);
        using var reviewer = await StaffTestAccounts.SignInAsync(app, await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer));
        var lesson = await CreateAsync(author, level.Id, $"New {Guid.NewGuid():N}");
        Assert.DoesNotContain(lesson.Slug, await reviewer.GetStringAsync("/catalog", Token), StringComparison.Ordinal);

        using var sent = await MoveAsync(author, lesson.Id, "in_review");
        using var published = await MoveAsync(reviewer, lesson.Id, "published");

        Assert.Equal(HttpStatusCode.OK, sent.StatusCode);
        Assert.Equal(HttpStatusCode.OK, published.StatusCode);
        Assert.Contains(lesson.Slug, await reviewer.GetStringAsync("/catalog", Token), StringComparison.Ordinal);
        var pack = await File.ReadAllTextAsync(Path.Combine(root.Path, "packs", lesson.Slug, "v1", "lesson.json"), Token);
        Assert.Equal("vi", JsonElement.Parse(pack).GetProperty("contentLanguage").GetString());
    }

    [Fact]
    public async Task ASecondImportLeavesAStudioLessonAlone()
    {
        var title = JsonElement.Parse("""{"en":"T","vi":"T"}""");
        var islandSlug = $"import-{Guid.NewGuid():N}";
        var catalog = new CatalogFile([new CatalogFileIsland(islandSlug, "live",
            [new CatalogFileLevel("l1", title, [new CatalogFileLesson($"{islandSlug}-lesson", 1, title)])])]);
        await ImportAsync(catalog);
        var levelId = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            (from level in db.Levels join island in db.Islands on level.IslandId equals island.Id where island.Slug == islandSlug select level.Id).SingleAsync(Token));
        using var author = await AuthorAsync();
        var created = await CreateAsync(author, levelId, $"Studio {Guid.NewGuid():N}");

        await ImportAsync(catalog);

        using var response = await author.GetAsync($"{LessonsPath}/{created.Id}", Token);
        Assert.Equal(JsonSerializer.Serialize(created), JsonSerializer.Serialize(await ApiTestClient.ReadAsync<LessonDetailResponse>(response)));
    }

    [Fact]
    public async Task TheListsNameTheLanguageOfTheLevel()
    {
        var level = await SeedLevelAsync("vi");
        using var author = await AuthorAsync();
        var lesson = await CreateAsync(author, level.Id, "Listed");

        var levels = (await author.GetFromJsonAsync<List<StaffLevelResponse>>("/staff/levels", Token))!;
        var lessons = (await author.GetFromJsonAsync<LessonListResponse>(LessonsPath, Token))!;

        var listed = Assert.Single(levels, candidate => candidate.Id == level.Id);
        Assert.Equal((level.IslandSlug, "vi", "Level"), (listed.IslandSlug, listed.ContentLanguage, listed.Title.En));
        Assert.Equal("vi", Assert.Single(lessons.Lessons, candidate => candidate.Id == lesson.Id).ContentLanguage);
        Assert.False(lessons.HasMore);
    }

    private async Task<(Guid Id, string IslandSlug)> SeedLevelAsync(string? contentLanguage)
    {
        var island = new Island
        {
            Id = Guid.NewGuid(),
            Slug = $"create-{Guid.NewGuid():N}",
            Sort = 50,
            Color = "#8FBFA8",
            NameJson = "{\"en\":\"Island\",\"vi\":\"Đảo\"}",
            Status = IslandStatus.Live,
        };
        var level = new Level { Id = Guid.NewGuid(), IslandId = island.Id, Sort = 0, TitleJson = "{\"en\":\"Level\",\"vi\":\"Cấp\"}", ContentLanguage = contentLanguage };
        await ApiTestClient.QueryDatabaseAsync(factory, db =>
        {
            db.Add(island);
            db.Add(level);
            return db.SaveChangesAsync(Token);
        });
        return (level.Id, island.Slug);
    }

    private async Task<HttpClient> AuthorAsync(WebApplicationFactory<Program>? app = null) =>
        await StaffTestAccounts.SignInAsync(app ?? factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Author));

    private Task<ImportSummary> ImportAsync(CatalogFile catalog) =>
        ApiTestClient.QueryDatabaseAsync(factory, db => CatalogImporter.ImportAsync(db, catalog, _ => "{}", Token));

    private static Task<HttpResponseMessage> PostAsync(HttpClient client, Guid levelId, string title) =>
        client.PostAsJsonAsync(LessonsPath, new { levelId, title = new { en = title, vi = "Bài học" } }, Token);

    private static async Task<HttpStatusCode> StatusAsync(HttpClient client, Guid levelId)
    {
        using var response = await PostAsync(client, levelId, "Lesson");
        return response.StatusCode;
    }

    private static async Task<LessonDetailResponse> CreateAsync(HttpClient client, Guid levelId, string title)
    {
        using var response = await PostAsync(client, levelId, title);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await ApiTestClient.ReadAsync<LessonDetailResponse>(response);
    }

    private static Task<HttpResponseMessage> SaveAsync(HttpClient client, Guid lessonId, object content) =>
        client.PutAsJsonAsync($"{LessonsPath}/{lessonId}/versions/1", new { content }, Token);

    private static Task<HttpResponseMessage> MoveAsync(HttpClient client, Guid lessonId, string to) =>
        client.PostAsJsonAsync($"{LessonsPath}/{lessonId}/versions/1/transition", new { to, note = (string?)null }, Token);

    private static async Task<LessonVersionResponse> ReadVersionAsync(HttpClient client, Guid lessonId) =>
        (await client.GetFromJsonAsync<LessonVersionResponse>($"{LessonsPath}/{lessonId}/versions/1", Token))!;
}
