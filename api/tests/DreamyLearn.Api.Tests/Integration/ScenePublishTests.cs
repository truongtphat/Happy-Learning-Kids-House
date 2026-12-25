using System.Net;
using System.Text.Json;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Tests.Packs;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class ScenePublishTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private readonly TempMediaRoot _root = new();
    private WebApplicationFactory<Program> _host = null!;
    private SceneClient _admin = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync()
    {
        _host = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", _root.Path));
        _admin = await SceneClient.SignInAsync(factory, _host);
    }

    public async ValueTask DisposeAsync()
    {
        _admin.Dispose();
        await _host.DisposeAsync();
        _root.Dispose();
    }

    [Fact]
    public async Task TheFolderHoldsEverythingTheAppNeeds()
    {
        var scene = await WithPicturesAsync();

        var published = await _admin.PublishAsync(scene);

        Assert.Equal((SceneMapper.Published, 1), (published.State, published.PublishedVersion));
        var file = SceneJson.Read<SceneFile>(await ReadFileAsync(scene, 1, "scene.json"));
        Assert.Equal((scene.Slug, scene.Name, scene.Content.Background), (file.SceneId, file.Name, file.Background));
        var list = SceneJson.Read<SceneFileList>(await ReadFileAsync(scene, 1, "files.json")).Files;
        Assert.Equal(
            SceneContentRules.Pictures(scene.Content).Append("scene.json").Order(StringComparer.Ordinal),
            list.Select(entry => entry.Path).Order(StringComparer.Ordinal));
        Assert.All(list, entry => Assert.Equal(entry.Bytes, new FileInfo(PathOf(scene, 1, entry.Path)).Length));
        // The apps refuse a field that is null instead of left out.
        using var json = JsonDocument.Parse(await ReadFileAsync(scene, 1, "scene.json"));
        Assert.False(json.RootElement.GetProperty("cheer").TryGetProperty("crossing", out _));
    }

    [Fact]
    public async Task EarlierVersionsStayAndCanBeUsedAgain()
    {
        var first = await _admin.PublishAsync(await WithPicturesAsync());
        var firstFile = await ReadFileAsync(first, 1, "scene.json");

        var changed = await _admin.SaveAsync(first, first.Content with { Friends = [] });
        Assert.Equal((SceneMapper.Changed, SceneMapper.Changed), (changed.State, (await _admin.ListedAsync(first.Id)).State));
        var second = await _admin.PublishAsync(changed);
        Assert.Equal([2, 1], second.Versions.Select(version => version.Version));
        Assert.Equal(firstFile, await ReadFileAsync(first, 1, "scene.json"));

        var restored = await _admin.PostAsync(second, "versions/1/restore");
        Assert.Equal((SceneMapper.Changed, 2), (restored.State, restored.PublishedVersion));
        Assert.Equal(SceneJson.Write(first.Content), SceneJson.Write(restored.Content));
        Assert.Equal(3, (await _admin.PublishAsync(restored)).PublishedVersion);
        Assert.Equal(firstFile, await ReadFileAsync(first, 3, "scene.json"));
    }

    [Fact]
    public async Task AnUnfinishedSceneIsNotPublished()
    {
        var blank = await _admin.CreateAsync();
        await RefusedAsync(blank, SceneContentRules.MissingPicture);

        var unknown = await _admin.SaveAsync(blank, blank.Content with { Background = "nowhere.webp" });
        using var refused = await _admin.SendAsync(HttpMethod.Post, $"/{blank.Id}/publish", new { unknown.DraftUpdatedAt }, HttpStatusCode.BadRequest);
        using var problem = JsonDocument.Parse(await refused.Content.ReadAsStringAsync(Token));
        Assert.Equal("nowhere.webp", Assert.Single(problem.RootElement.GetProperty("missingMedia").EnumerateArray()).GetString());

        var heavy = await _admin.SaveAsync(unknown, blank.Content with
        {
            Background = await _admin.AddPictureAsync(SceneContentRules.MaxPictureBytes),
            Friends = [Friend(await _admin.AddPictureAsync(1))],
        });
        await RefusedAsync(heavy, SceneContentRules.SceneTooLarge);
        Assert.False(Directory.Exists(Path.Combine(_root.Path, "packs", "scenes", blank.Slug)));

        var justFits = await _admin.SaveAsync(heavy, heavy.Content with { Friends = [] });
        Assert.Equal(1, (await _admin.PublishAsync(justFits)).PublishedVersion);
    }

    [Fact]
    public async Task AfterAFailureChildrenKeepTheOldVersionAndTryingAgainWorks()
    {
        var first = await _admin.PublishAsync(await WithPicturesAsync());
        var lost = await _admin.AddPictureAsync();
        var changed = await _admin.SaveAsync(first, first.Content with { Background = lost });
        var storage = _host.Services.GetRequiredService<IMediaStorage>();
        await storage.DeleteAsync($"media/image/{lost}", Token);

        await _admin.SendAsync(HttpMethod.Post, $"/{first.Id}/publish", new { changed.DraftUpdatedAt }, HttpStatusCode.InternalServerError);

        var afterwards = await _admin.GetAsync(first.Id);
        Assert.Equal((SceneMapper.Changed, 1), (afterwards.State, afterwards.PublishedVersion));
        Assert.Single(afterwards.Versions);

        using var found = new MemoryStream(new byte[64]);
        await storage.SaveAsync($"media/image/{lost}", found, "image/webp", Token);
        Assert.Equal(2, (await _admin.PublishAsync(afterwards)).PublishedVersion);
        Assert.Equal(lost, SceneJson.Read<SceneFile>(await ReadFileAsync(first, 2, "scene.json")).Background);
    }

    [Fact]
    public async Task TwoPublishingAtOnceMakeNoDoubleVersion()
    {
        var scene = await WithPicturesAsync();

        var statuses = await Task.WhenAll(Enumerable.Range(0, 4).Select(async _ =>
        {
            using var admin = await SceneClient.SignInAsync(factory, _host);
            return await admin.TryPublishAsync(scene);
        }));

        Assert.All(statuses, status => Assert.True(status is HttpStatusCode.OK or HttpStatusCode.Conflict, $"{status}"));
        var versions = await ApiTestClient.QueryDatabaseAsync(factory, db => db.SceneVersions.CountAsync(version => version.SceneId == scene.Id, Token));
        Assert.Equal(statuses.Count(status => status == HttpStatusCode.OK), versions);
    }

    private async Task<SceneResponse> WithPicturesAsync()
    {
        var scene = await _admin.CreateAsync();
        return await _admin.SaveAsync(scene, scene.Content with
        {
            Background = await _admin.AddPictureAsync(),
            Friends = [Friend(await _admin.AddPictureAsync())],
        });
    }

    private static SceneFriend Friend(string image) => new("f1", image, new ScenePlace(29, 13.7, 8.5), "hop", new ScenePlace(64, 5, 21.5), Turn: 62);

    private Task RefusedAsync(SceneResponse scene, params string[] codes) =>
        _admin.RefusedAsync(HttpMethod.Post, $"/{scene.Id}/publish", new { scene.DraftUpdatedAt }, codes);

    private string PathOf(SceneResponse scene, int version, string file) =>
        Path.Combine(_root.Path, "packs", "scenes", scene.Slug, $"v{version}", file);

    private Task<string> ReadFileAsync(SceneResponse scene, int version, string file) => File.ReadAllTextAsync(PathOf(scene, version, file), Token);
}
