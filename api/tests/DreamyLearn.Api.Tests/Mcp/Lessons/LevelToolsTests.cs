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
public sealed class LevelToolsTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private McpTestHost _host = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => _host = await McpTestHost.StartAsync(factory);

    public ValueTask DisposeAsync() => _host.DisposeAsync();

    [Fact]
    public async Task ALevelIsProposedWithTheMarkOfTheListSeen()
    {
        var levelId = await AddLevelAsync(factory, "vi");
        var (_, studio, tool) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Levels);
        using var _ = studio;
        var island = (await tool.AskAsync("list_levels")).GetProperty("islands").EnumerateArray()
            .Single(found => found.GetProperty("island").GetString() == LessonTestData.IslandSlug);
        var level = island.GetProperty("levels").EnumerateArray().Single(found => found.GetProperty("levelId").GetGuid() == levelId);
        Assert.Equal("vi", level.GetProperty("contentLanguage").GetString());

        var added = await tool.AskAsync("propose_level", new { island = LessonTestData.IslandSlug, title = new { en = "Up to 100", vi = "Đến 100" } });
        var order = island.GetProperty("levels").EnumerateArray().Select(found => found.GetProperty("levelId").GetGuid()).ToList();
        var ordered = await tool.AskAsync("propose_level", new { island = LessonTestData.IslandSlug, order, orderMark = island.GetProperty("orderMark").GetString() });

        Assert.Equal("open", added.GetProperty("state").GetString());
        var stored = await ApiTestClient.QueryDatabaseAsync(factory, db => db.ContentProposals.AsNoTracking().SingleAsync(proposal => proposal.Id == ordered.GetProperty("id").GetGuid(), Token));
        Assert.Equal(island.GetProperty("orderMark").GetString(), stored.BasedOn);
    }

    [Fact]
    public async Task WhatIsNotPossibleIsExplained()
    {
        var (_, studio, tool) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Levels);
        using var _ = studio;
        var slug = $"levels-{UniqueText.Letters()}";
        var ids = new[] { Guid.NewGuid(), Guid.NewGuid() };
        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            const string name = "{\"en\":\"A\",\"vi\":\"A\"}";
            var island = new Island { Id = Guid.NewGuid(), Slug = slug, Sort = 80, Color = "#8FBFA8", NameJson = name, Status = IslandStatus.Live };
            db.Add(island);
            db.AddRange(ids.Select((id, sort) => new Level { Id = id, IslandId = island.Id, Sort = sort, TitleJson = name }));
            db.Add(new Lesson { Id = Guid.NewGuid(), LevelId = ids[0], Slug = $"kept-{Guid.NewGuid():N}", Sort = 0, TitleJson = name });
            return await db.SaveChangesAsync(Token);
        });

        async Task<string> ProblemAsync(object arguments) => CodesOf(await tool.AskAsync("propose_level", arguments)).Single();
        Assert.Equal("level_has_lessons", await ProblemAsync(new { island = slug, order = ids.Reverse() }));
        Assert.Equal("level_order_mismatch", await ProblemAsync(new { island = slug, order = ids.Take(1) }));
        Assert.Equal("unknown_island", await ProblemAsync(new { island = "nowhere", title = new { en = "A", vi = "A" } }));
        Assert.Equal("new_or_order", await ProblemAsync(new { island = slug }));
        Assert.Contains("title", (await tool.AskAsync("propose_level", new { island = slug, title = new { en = "A" } }))
            .GetProperty("problems").EnumerateArray().Select(problem => problem.GetProperty("path").GetString()));
    }

    [Theory]
    [Trait(Attack.Number, "C5")]
    [InlineData(AiAreas.Ideas, new string[0])]
    [InlineData(AiAreas.Levels, new[] { "list_levels", "propose_level" })]
    [InlineData(AiAreas.Curriculum, new[] { "list_curriculum" })]
    [InlineData(AiAreas.Sound, new[] { "list_missing_audio" })]
    [InlineData(AiAreas.Lessons, new[]
    {
        "check_lesson", "create_lesson", "get_lesson", "list_curriculum", "list_lessons", "list_levels", "list_missing_audio", "start_lesson_version",
        "submit_lesson", "update_lesson",
    })]
    public async Task AnAreaOpensOnlyItsTools(string area, string[] expected)
    {
        var (staffId, studio, tool) = await _host.ConnectAsync(StaffRole.Contributor, areas: area);
        using var _ = studio;
        string[] all =
        [
            "check_lesson", "create_lesson", "get_lesson", "list_curriculum", "list_lessons", "list_levels", "list_missing_audio", "propose_level",
            "start_lesson_version", "submit_lesson", "update_lesson",
        ];

        var listed = (await tool.ListToolsAsync(cancellationToken: Token)).Select(found => found.Name).ToList();

        Assert.Equal(expected, all.Where(listed.Contains));
        foreach (var name in all.Except(expected))
        {
            Assert.Equal("area_missing", await tool.CodeAsync(name, McpSamples.For(name, staffId)[0]));
        }
    }
}
