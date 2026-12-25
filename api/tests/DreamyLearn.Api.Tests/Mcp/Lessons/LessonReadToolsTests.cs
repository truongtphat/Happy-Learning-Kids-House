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
public sealed class LessonReadToolsTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private McpTestHost _host = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => _host = await McpTestHost.StartAsync(factory);

    public ValueTask DisposeAsync() => _host.DisposeAsync();

    [Fact]
    public async Task LessonsAreFoundInBothLanguagesWithoutAccents()
    {
        var word = $"w{UniqueText.Letters()}"[..12];
        var (_, tool) = await ConnectAsync();
        var lessonId = LessonIdOf(await tool.CreateAsync(await AddLevelAsync(factory), Content($"Count {word}", $"Đếm đến mười {word}")));

        foreach (var search in new[] { $"count {word}", $"DEM muoi {word}", $"đếm {word}" })
        {
            var found = (await tool.AskAsync("list_lessons", new { search })).GetProperty("lessons").EnumerateArray().Single();
            Assert.Equal((lessonId, "draft"), (LessonIdOf(found), found.GetProperty("ownState").GetString()));
            Assert.Equal($"Count {word}", found.GetProperty("content").GetProperty("goal").GetProperty("en").GetString());
        }

        Assert.Empty((await tool.AskAsync("list_lessons", new { search = $"swim {word}" })).GetProperty("lessons").EnumerateArray());
    }

    [Fact]
    [Trait(Attack.Number, "C2")]
    public async Task OnlyPublishedLessonsOfOthersAreListedAndReadWithoutTheirNote()
    {
        var word = $"w{UniqueText.Letters()}"[..12];
        var levelId = await AddLevelAsync(factory);
        var (_, owner) = await ConnectAsync();
        var (_, other) = await ConnectAsync(StaffRole.Admin);
        var hidden = LessonIdOf(await owner.CreateAsync(levelId, Content($"Hidden {word}")));
        var published = LessonIdOf(await owner.CreateAsync(levelId, Content($"Shown {word}")));
        await SetStateAsync(factory, published, LessonVersionStatus.Published, "Only for the maker");

        var listed = (await other.AskAsync("list_lessons", new { search = word, levelId })).GetProperty("lessons").EnumerateArray().Select(LessonIdOf);
        var read = await other.AskAsync("get_lesson", new { lessonId = published });

        Assert.Equal([published], listed);
        Assert.False(read.TryGetProperty("reviewNote", out _));
        Assert.False(read.GetProperty("isOwn").GetBoolean());
        Assert.Equal($"Shown {word}", read.GetProperty("content").GetProperty("objective").GetProperty("en").GetString());
        Assert.NotEqual(hidden, published);
    }

    [Fact]
    public async Task LongListsComeInParts()
    {
        var levelId = await AddLevelAsync(factory);
        var (staffId, tool) = await ConnectAsync();
        var count = LessonReadTools.PageSize + 2;
        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            for (var number = 0; number < count; number++)
            {
                var lesson = new Lesson { Id = Guid.NewGuid(), LevelId = levelId, Slug = $"page-{Guid.NewGuid():N}", Sort = number, TitleJson = "{\"en\":\"A\",\"vi\":\"A\"}" };
                db.Add(lesson);
                db.Add(new LessonVersion { Id = Guid.NewGuid(), LessonId = lesson.Id, Version = 1, ContentJson = "{}", Status = LessonVersionStatus.Draft, AuthorId = staffId });
            }

            return await db.SaveChangesAsync(Token);
        });

        var first = await tool.AskAsync("list_lessons", new { levelId });
        var second = await tool.AskAsync("list_lessons", new { levelId, cursor = first.GetProperty("nextCursor").GetGuid() });

        var all = first.GetProperty("lessons").EnumerateArray().Concat(second.GetProperty("lessons").EnumerateArray()).Select(LessonIdOf).ToList();
        Assert.Equal(count, all.Distinct().Count());
        Assert.False(second.TryGetProperty("nextCursor", out _));
    }

    [Fact]
    public async Task TextsWithoutARecordingAreListed()
    {
        var (_, tool) = await ConnectAsync();
        var lessonId = LessonIdOf(await tool.CreateAsync(await AddLevelAsync(factory)));
        await SetStateAsync(factory, lessonId, LessonVersionStatus.Published);

        var missing = await FindMissingAsync(tool, lessonId);
        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            var version = await db.LessonVersions.SingleAsync(candidate => candidate.LessonId == lessonId, Token);
            var content = JsonNode.Parse(version.ContentJson)!;
            content["activities"]![0]!["promptAudio"] = new JsonObject { ["en"] = new JsonObject { ["anna"] = "cat-en.opus" } };
            version.ContentJson = content.ToJsonString();
            return await db.SaveChangesAsync(Token);
        });

        Assert.Equal(["en", "vi"], missing);
        Assert.Equal(["vi"], await FindMissingAsync(tool, lessonId));
    }

    private static async Task<List<string>> FindMissingAsync(McpClient tool, Guid lessonId)
    {
        for (Guid? cursor = null; ;)
        {
            var page = await tool.AskAsync("list_missing_audio", new { cursor });
            foreach (var lesson in page.GetProperty("lessons").EnumerateArray().Where(lesson => LessonIdOf(lesson) == lessonId))
            {
                return lesson.GetProperty("content").EnumerateArray().Select(text => text.GetProperty("language").GetString()!).Order().ToList();
            }

            Assert.True(page.TryGetProperty("nextCursor", out var next));
            cursor = next.GetGuid();
        }
    }

    private async Task<(Guid StaffId, McpClient Tool)> ConnectAsync(StaffRole role = StaffRole.Contributor)
    {
        var (id, studio, tool) = await _host.ConnectAsync(role, areas: AiAreas.Lessons);
        studio.Dispose();
        return (id, tool);
    }
}
