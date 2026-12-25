using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class SceneUseTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private readonly TempMediaRoot _root = new();
    private readonly string _name = $"use-{Guid.NewGuid():N}"[..20];
    private WebApplicationFactory<Program> _host = null!;
    private SceneClient _admin = null!;
    private Guid _islandId;
    private Guid _lessonId;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    private string IslandPlace => $"islands/{_islandId}";

    private string LessonPlace => $"lessons/{_lessonId}";

    public async ValueTask InitializeAsync()
    {
        _host = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", _root.Path));
        _admin = await SceneClient.SignInAsync(factory, _host);
        await SeedIslandAsync();
    }

    public async ValueTask DisposeAsync()
    {
        _admin.Dispose();
        await _host.DisposeAsync();
        _root.Dispose();
    }

    [Fact]
    public async Task ChildrenGetTheChosenSceneAndItsNewestVersion()
    {
        var forIsland = await _admin.CreatePublishedAsync();
        var forLesson = await _admin.CreatePublishedAsync();

        using var island = await _admin.ChooseAsync(IslandPlace, forIsland.Id);
        using var lesson = await _admin.ChooseAsync(LessonPlace, forLesson.Id);

        Assert.Equal(new SceneChoiceResponse(forIsland.Id), await ApiTestClient.ReadAsync<SceneChoiceResponse>(island));
        Assert.Equal(forIsland.Id, (await _admin.IslandAsync(_islandId)).SceneId);
        Assert.Equal((new CatalogSceneResponse(forIsland.Slug, 1), new CatalogSceneResponse(forLesson.Slug, 1)), await PublishedScenesAsync());

        await _admin.PublishAsync(forIsland);
        Assert.Equal((new CatalogSceneResponse(forIsland.Slug, 2), new CatalogSceneResponse(forLesson.Slug, 1)), await PublishedScenesAsync());

        using var clearedIsland = await _admin.ChooseAsync(IslandPlace, null);
        using var clearedLesson = await _admin.ChooseAsync(LessonPlace, null);
        Assert.Equal((null, null), await PublishedScenesAsync());
        // The apps refuse a scene that is null instead of left out.
        Assert.DoesNotContain("null", await CatalogTextAsync(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task AUsedSceneSaysWhereAndCannotBeArchived()
    {
        var scene = await _admin.CreatePublishedAsync();
        using var island = await _admin.ChooseAsync(IslandPlace, scene.Id);
        using var lesson = await _admin.ChooseAsync(LessonPlace, scene.Id);

        SceneUse[] expected =
        [
            new(SceneUses.Island, _islandId, new LocalizedTextResponse("Island", "Đảo")),
            new(SceneUses.Lesson, _lessonId, new LocalizedTextResponse("Lesson", "Bài")),
        ];
        Assert.Equal(expected, (await _admin.GetAsync(scene.Id)).UsedBy);
        Assert.Equal(expected, (await _admin.ListedAsync(scene.Id)).UsedBy);

        using var clearedIsland = await _admin.ChooseAsync(IslandPlace, null);
        using var refused = await _admin.SendAsync(HttpMethod.Post, $"/{scene.Id}/archive", null, HttpStatusCode.Conflict);
        Assert.Equal([SceneEndpoints.SceneInUse], await ApiTestClient.ErrorCodesAsync(refused));
        Assert.Equal(SceneMapper.Published, (await _admin.GetAsync(scene.Id)).State);

        using var clearedLesson = await _admin.ChooseAsync(LessonPlace, null);
        Assert.Equal(SceneMapper.Archived, (await _admin.PostAsync(scene, "archive")).State);
    }

    [Fact]
    public async Task OnlyAPublishedSceneThatIsNotArchivedCanBeChosen()
    {
        var used = await _admin.CreatePublishedAsync();
        using var chosen = await _admin.ChooseAsync(IslandPlace, used.Id);
        var draft = await _admin.CreateAsync();
        var archived = await _admin.PostAsync(await _admin.CreatePublishedAsync(), "archive");

        foreach (var sceneId in new[] { draft.Id, archived.Id, Guid.NewGuid() })
        {
            using var refused = await _admin.ChooseAsync(IslandPlace, sceneId, HttpStatusCode.BadRequest);
            Assert.Equal([SceneUseEndpoints.SceneNotPublished], await ApiTestClient.ErrorCodesAsync(refused));
        }

        Assert.Equal(used.Id, (await _admin.IslandAsync(_islandId)).SceneId);
        using var noIsland = await _admin.ChooseAsync($"islands/{Guid.NewGuid()}", used.Id, HttpStatusCode.NotFound);
        using var noLesson = await _admin.ChooseAsync($"lessons/{Guid.NewGuid()}", null, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task ARequestWithoutTheFieldDoesNotClearTheChoice()
    {
        var scene = await _admin.CreatePublishedAsync();
        using var chosen = await _admin.ChooseAsync(IslandPlace, scene.Id);
        // Development throws for an unreadable request; a deployed server answers 400.
        await using var asDeployed = _host.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false)));
        using var admin = await StaffTestAccounts.SignInAsync(asDeployed, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));

        using var response = await admin.PutAsJsonAsync($"/staff/{IslandPlace}/scene", new { }, Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(scene.Id, (await _admin.IslandAsync(_islandId)).SceneId);
    }

    [Fact]
    public async Task WhenTheCatalogCannotBeWrittenTheOldChoiceStays()
    {
        var scene = await _admin.CreatePublishedAsync();
        await using var broken = _host.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.AddSingleton<IMediaStorage, FullStorage>()));
        using var admin = await SceneClient.SignInAsync(factory, broken);

        using var failed = await admin.ChooseAsync(IslandPlace, scene.Id, HttpStatusCode.InternalServerError);

        Assert.Null((await _admin.IslandAsync(_islandId)).SceneId);
    }

    [Fact]
    public async Task ChoicesAtTheSameMomentAreAllInTheCatalog()
    {
        for (var round = 0; round < 5; round++)
        {
            var scene = await _admin.CreatePublishedAsync();
            var expected = new CatalogSceneResponse(scene.Slug, 1);

            var responses = await Task.WhenAll(_admin.ChooseAsync(IslandPlace, scene.Id), _admin.ChooseAsync(LessonPlace, scene.Id));

            Assert.Equal((expected, expected), await PublishedScenesAsync());
            Assert.All(responses, response => response.Dispose());
        }
    }

    [Fact]
    public async Task ASceneIsNeverArchivedAndInUse()
    {
        using var admin = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));
        for (var round = 0; round < 5; round++)
        {
            var scene = await _admin.CreatePublishedAsync();

            var responses = await Task.WhenAll(
                admin.PutAsJsonAsync($"/staff/{IslandPlace}/scene", new { sceneId = scene.Id }, Token),
                admin.PostAsync($"{SceneClient.Address}/{scene.Id}/archive", null, Token));

            var after = await _admin.GetAsync(scene.Id);
            Assert.NotEqual(after.State == SceneMapper.Archived, after.UsedBy.Count > 0);
            Assert.All(responses, response => response.Dispose());
        }
    }

    [Fact]
    public async Task OnlyAnAdminMayChoose()
    {
        using var author = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Author));
        using var reviewer = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer));
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        foreach (var client in new[] { author, reviewer, parent })
        {
            using var list = await client.GetAsync("/staff/islands", Token);
            using var island = await client.PutAsJsonAsync($"/staff/{IslandPlace}/scene", new { sceneId = (Guid?)null }, Token);
            using var lesson = await client.PutAsJsonAsync($"/staff/{LessonPlace}/scene", new { sceneId = (Guid?)null }, Token);
            Assert.All([list, island, lesson], response => Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode));
        }
    }

    private Task<string> CatalogTextAsync() => File.ReadAllTextAsync(Path.Combine(_root.Path, "packs", "catalog.json"), Token);

    private async Task<(CatalogSceneResponse? Island, CatalogSceneResponse? Lesson)> PublishedScenesAsync()
    {
        var catalog = JsonSerializer.Deserialize<CatalogResponse>(await CatalogTextAsync(), JsonSerializerOptions.Web)!;
        var island = Assert.Single(catalog.Islands, island => island.Id == _name);
        return (island.Scene, Assert.Single(Assert.Single(island.Levels).Lessons).Scene);
    }

    private Task<int> SeedIslandAsync() => ApiTestClient.QueryDatabaseAsync(factory, db =>
    {
        var island = new Island
        {
            Id = _islandId = Guid.NewGuid(),
            Slug = _name,
            Sort = 90,
            Color = "#8FBFA8",
            NameJson = """{"en":"Island","vi":"Đảo"}""",
            Status = IslandStatus.Live,
        };
        var level = new Level { Id = Guid.NewGuid(), IslandId = island.Id, Sort = 1, TitleJson = """{"en":"Level","vi":"Cấp"}""" };
        level.Lessons.Add(new Lesson
        {
            Id = _lessonId = Guid.NewGuid(),
            LevelId = level.Id,
            Slug = _name,
            Sort = 1,
            TitleJson = """{"en":"Lesson","vi":"Bài"}""",
            CurrentPublishedVersion = 1,
        });
        island.Levels.Add(level);
        db.Islands.Add(island);
        return db.SaveChangesAsync(Token);
    });

    private sealed class FullStorage : IMediaStorage
    {
        public Task SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken) =>
            throw new IOException("The disk is full.");

        public Task<Stream?> OpenReadAsync(string key, CancellationToken cancellationToken) => Task.FromResult<Stream?>(null);

        public Task DeleteAsync(string key, CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
