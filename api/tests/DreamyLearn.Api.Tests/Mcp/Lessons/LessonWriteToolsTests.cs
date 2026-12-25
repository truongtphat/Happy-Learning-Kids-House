using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Mcp.Tools.Lessons;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.Security;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Client;
using static DreamyLearn.Api.Tests.Mcp.Lessons.LessonToolData;

namespace DreamyLearn.Api.Tests.Mcp.Lessons;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LessonWriteToolsTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private McpTestHost _host = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => _host = await McpTestHost.StartAsync(factory);

    public ValueTask DisposeAsync() => _host.DisposeAsync();

    [Fact]
    public async Task FromAGoalWithoutLessonsToAReview()
    {
        var goal = $"story-{UniqueText.Letters()}";
        await LessonTestClient.AddGoalAsync(factory, goal);
        var levelId = await AddLevelAsync(factory);
        var (_, tool) = await ConnectAsync();

        var goals = await tool.AskAsync("list_curriculum");
        var listed = goals.GetProperty("goals").EnumerateArray().ToList();
        Assert.Equal(0, Assert.Single(listed, found => found.GetProperty("code").GetString() == goal).GetProperty("lessons").GetInt32());
        var counts = listed.ConvertAll(found => found.GetProperty("lessons").GetInt32());
        Assert.Equal(counts.Order(), counts);

        var content = Content();
        content["curriculum"] = LessonTestClient.Goals($"no-{goal}");
        content["activities"]![0]!["prompt"]!["vi"] = "Xem www.example.com";
        var created = await tool.CreateAsync(levelId, content);
        Assert.Equal(["link", "unknown_goal"], CodesOf(created).Order());
        Assert.Equal("draft", created.GetProperty("state").GetString());
        var lessonId = LessonIdOf(created);
        Assert.Equal("lesson_not_ready", await tool.CodeAsync("submit_lesson", new { lessonId, version = 1 }));

        content["curriculum"] = LessonTestClient.Goals(goal);
        content["activities"]![0]!["prompt"]!["vi"] = "Chạm vào con mèo.";
        var corrected = await UpdateAsync(tool, created, content);
        Assert.Empty(CodesOf(corrected));
        var sent = await tool.AskAsync("submit_lesson", new { lessonId, version = 1 });
        Assert.Equal("in_review", sent.GetProperty("state").GetString());

        var mine = (await tool.AskAsync("list_my_work", new { kind = "Lessons" })).GetProperty("items").EnumerateArray().Single();
        Assert.Equal(("in_review", lessonId, 1), (mine.GetProperty("state").GetString(), LessonIdOf(mine), mine.GetProperty("version").GetInt32()));
        Assert.Equal("not_draft", (await UpdateAsync(tool, sent, content)).GetProperty("error").GetString());

        await SetStateAsync(factory, lessonId, LessonVersionStatus.Draft, "Shorter, please");
        var read = await tool.AskAsync("get_lesson", new { lessonId });
        Assert.Equal("Shorter, please", read.GetProperty("reviewNote").GetString());
    }

    [Fact]
    [Trait(Attack.Number, "D1")]
    public async Task SendingALessonAsksForAReviewAndPublishesNothingEvenForAnAdmin()
    {
        var (_, tool) = await ConnectAsync(StaffRole.Admin);
        var lessonId = LessonIdOf(await tool.CreateAsync(await AddLevelAsync(factory)));

        Assert.Null(await tool.CodeAsync("submit_lesson", new { lessonId, version = 1 }));

        var stored = await FindAsync(lessonId);
        Assert.Equal((LessonVersionStatus.InReview, null), (stored.Status, stored.PublishedAt));
        Assert.Null(await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.Lessons.Where(lesson => lesson.Id == lessonId).Select(lesson => lesson.CurrentPublishedVersion).SingleAsync(Token)));
    }

    [Fact]
    [Trait(Attack.Number, "D11")]
    public async Task OnlyOwnLessonsAreListed()
    {
        var (_, owner) = await ConnectAsync();
        var (_, other) = await ConnectAsync();
        var (_, admin) = await ConnectAsync(StaffRole.Admin);
        var lessonId = LessonIdOf(await owner.CreateAsync(await AddLevelAsync(factory)));

        async Task<IEnumerable<Guid>> ListedAsync(McpClient tool) =>
            (await tool.AskAsync("list_my_work", new { kind = "Lessons" })).GetProperty("items").EnumerateArray().Select(LessonIdOf).ToList();

        Assert.Equal([lessonId], await ListedAsync(owner));
        Assert.Empty(await ListedAsync(other));
        Assert.Empty(await ListedAsync(admin));
    }

    [Fact]
    public async Task ANewLessonGetsItsPlaceItsMakerAndItsToolFromTheServer()
    {
        var levelId = await AddLevelAsync(factory, "en");
        var (staffId, tool) = await ConnectAsync();

        var created = await tool.CreateAsync(levelId);

        var stored = await FindAsync(LessonIdOf(created));
        Assert.Equal((staffId, LessonVersionStatus.Draft), (stored.AuthorId, stored.Status));
        Assert.NotNull(stored.MadeWith);
        Assert.Equal("en", JsonNode.Parse(stored.ContentJson)!["contentLanguage"]!.GetValue<string>());
        Assert.DoesNotContain("lesson_place_mismatch", CodesOf(await UpdateAsync(tool, created, Content())));
    }

    [Fact]
    public async Task WrongInputIsExplainedAndSavesNothing()
    {
        var levelId = await AddLevelAsync(factory);
        var (staffId, tool) = await ConnectAsync();
        var elsewhere = Content();
        elsewhere["island"] = "math";
        var unknownField = Content();
        unknownField["status"] = "published";

        Assert.Equal("invalid_title", (await tool.CreateAsync(levelId, title: "<b>A</b>")).GetProperty("error").GetString());
        Assert.Equal("not_found", (await tool.CreateAsync(Guid.NewGuid())).GetProperty("error").GetString());
        Assert.Equal("lesson_place_mismatch", (await tool.CreateAsync(levelId, elsewhere)).GetProperty("error").GetString());
        var refused = await tool.CreateAsync(levelId, unknownField);
        Assert.Equal(("invalid_content", "unknown_field"), (refused.GetProperty("error").GetString(), CodesOf(refused).Single()));
        Assert.Equal("invalid_arguments", await tool.CodeAsync("create_lesson", new { levelId, title = new { en = "A", vi = "A" }, content = Content(), status = "published" }));
        Assert.Equal("invalid_slug", await tool.CodeAsync("create_lesson", new { levelId, title = new { en = "A", vi = "A" }, content = Content(), slug = "../catalog" }));
        Assert.False(await ApiTestClient.QueryDatabaseAsync(factory, db => db.LessonVersions.AnyAsync(version => version.AuthorId == staffId, Token)));
    }

    [Fact]
    [Trait(Attack.Number, "D9")]
    public async Task AUsedNameIsNotGivenAgain()
    {
        var levelId = await AddLevelAsync(factory);
        var (_, tool) = await ConnectAsync();
        var slug = $"taken-{UniqueText.Letters()}";
        object Named() => new { levelId, title = new { en = "A", vi = "A" }, content = Content(), slug };

        Assert.Null(await tool.CodeAsync("create_lesson", Named()));
        Assert.Equal("slug_taken", await tool.CodeAsync("create_lesson", Named()));
    }

    [Fact]
    public async Task AnOlderChangeDoesNotOverwriteANewerOne()
    {
        var (_, tool) = await ConnectAsync();
        var created = await tool.CreateAsync(await AddLevelAsync(factory));
        await UpdateAsync(tool, created, Content("Newer"));

        var late = await UpdateAsync(tool, created, Content("Older"));

        Assert.Equal("changed_since", late.GetProperty("error").GetString());
        Assert.Contains("Newer", (await FindAsync(LessonIdOf(created))).ContentJson, StringComparison.Ordinal);
    }

    [Theory]
    [Trait(Attack.Number, "C2")]
    [InlineData(StaffRole.Contributor)]
    [InlineData(StaffRole.Admin)]
    public async Task ADraftOfSomeoneElseIsLikeAnUnknownOne(StaffRole role)
    {
        var (_, owner) = await ConnectAsync();
        var (_, other) = await ConnectAsync(role);
        var created = await owner.CreateAsync(await AddLevelAsync(factory));

        foreach (var lessonId in new[] { LessonIdOf(created), Guid.NewGuid() })
        {
            Assert.Equal("not_found", await other.CodeAsync("get_lesson", new { lessonId }));
            Assert.Equal("not_found", await other.CodeAsync("get_lesson", new { lessonId, version = 1 }));
            Assert.Equal("not_found", await other.CodeAsync("check_lesson", new { lessonId, version = 1 }));
            Assert.Equal("not_found", await other.CodeAsync("submit_lesson", new { lessonId, version = 1 }));
            Assert.Equal("not_found", await other.CodeAsync("start_lesson_version", new { lessonId }));
            Assert.Equal("not_found", await other.CodeAsync(
                "update_lesson",
                new { lessonId, version = 1, content = Content(), seenHash = created.GetProperty("contentHash").GetString() }));
        }
    }

    [Fact]
    [Trait(Attack.Number, "C2")]
    public async Task ANewVersionIsNeverACopyOfSomeoneElsesDraft()
    {
        var (_, owner) = await ConnectAsync();
        var (staffId, other) = await ConnectAsync();
        var lessonId = LessonIdOf(await owner.CreateAsync(await AddLevelAsync(factory), Content("Published goal")));
        await SetStateAsync(factory, lessonId, LessonVersionStatus.Published);
        var second = await owner.AskAsync("start_lesson_version", new { lessonId });
        await UpdateAsync(owner, second, Content("Secret plan"));

        var started = await other.AskAsync("start_lesson_version", new { lessonId });

        Assert.Equal(3, started.GetProperty("version").GetInt32());
        var stored = await FindAsync(lessonId, 3);
        Assert.Equal(staffId, stored.AuthorId);
        Assert.Contains("Published goal", stored.ContentJson, StringComparison.Ordinal);
        Assert.Equal("open_version_exists", await other.CodeAsync("start_lesson_version", new { lessonId }));
    }

    [Fact]
    [Trait(Attack.Number, "E8")]
    public async Task OpenDraftsAreLimitedAlsoAtTheSameMoment()
    {
        var levelId = await AddLevelAsync(factory);
        var (staffId, tool) = await ConnectAsync();
        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            for (var number = 0; number < OpenDraftLimit.MaxOpen - 1; number++)
            {
                var lesson = new Lesson { Id = Guid.NewGuid(), LevelId = levelId, Slug = $"many-{Guid.NewGuid():N}", Sort = number, TitleJson = "{\"en\":\"A\",\"vi\":\"A\"}" };
                db.Add(lesson);
                db.Add(new LessonVersion { Id = Guid.NewGuid(), LessonId = lesson.Id, Version = 1, ContentJson = "{}", Status = LessonVersionStatus.Draft, AuthorId = staffId, MadeWith = "test" });
            }

            return await db.SaveChangesAsync(Token);
        });

        var answers = await Task.WhenAll(Enumerable.Range(0, Attack.CallsAtOnce).Select(number => tool.CreateAsync(levelId, title: $"Letter {number}")));

        Assert.Equal(Attack.CallsAtOnce - 1, answers.Count(answer => answer.TryGetProperty("error", out var code) && code.GetString() == "too_many_open_drafts"));
    }

    private static Task<JsonElement> UpdateAsync(McpClient tool, JsonElement seen, JsonObject content) => tool.AskAsync(
        "update_lesson",
        new { lessonId = LessonIdOf(seen), version = seen.GetProperty("version").GetInt32(), content, seenHash = seen.GetProperty("contentHash").GetString() });

    private async Task<(Guid StaffId, McpClient Tool)> ConnectAsync(StaffRole role = StaffRole.Contributor)
    {
        var (id, studio, tool) = await _host.ConnectAsync(role, areas: AiAreas.Lessons);
        studio.Dispose();
        return (id, tool);
    }

    private Task<LessonVersion> FindAsync(Guid lessonId, int number = 1) => ApiTestClient.QueryDatabaseAsync(factory, db =>
        db.LessonVersions.AsNoTracking().SingleAsync(version => version.LessonId == lessonId && version.Version == number, Token));
}
