using System.Net;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class SceneTests(PostgresApiFactory factory) : IAsyncLifetime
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
    public async Task ABlankSceneIsSavedAndCopied()
    {
        var blank = await _admin.CreateAsync();
        Assert.Equal((SceneMapper.Draft, "none"), (blank.State, blank.Content.Outfit.Head));
        Assert.Null(blank.Content.Background);

        var saved = await _admin.SaveAsync(blank, blank.Content with { Background = "later.webp", Outfit = new SceneOutfit("leaf-crown", "teal", "plum") });
        var copy = await _admin.CreateAsync(copyOf: blank.Id);

        Assert.True(saved.DraftUpdatedAt > blank.DraftUpdatedAt);
        Assert.Equal(saved.DraftUpdatedAt, (await _admin.GetAsync(blank.Id)).DraftUpdatedAt);
        Assert.Equal(("later.webp", "teal"), (copy.Content.Background, copy.Content.Outfit.Scarf));
        Assert.NotEqual(saved.Slug, copy.Slug);
        var listed = await _admin.ListedAsync(blank.Id);
        Assert.Equal(("later.webp", "leaf-crown", null), (listed.Background, listed.Head, listed.PublishedVersion));
        await _admin.SendAsync(HttpMethod.Post, "", new { name = SceneClient.NewName(), copyOf = Guid.NewGuid() }, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task TheSecondWindowIsToldInsteadOfOverwriting()
    {
        var scene = await _admin.CreateAsync();
        await _admin.SaveAsync(scene, scene.Content with { Background = "first.webp" });

        using var save = await _admin.SendAsync(HttpMethod.Put, $"/{scene.Id}/draft", SceneClient.Draft(scene, scene.Content), HttpStatusCode.Conflict);
        using var publish = await _admin.SendAsync(HttpMethod.Post, $"/{scene.Id}/publish", new { scene.DraftUpdatedAt }, HttpStatusCode.Conflict);
        using var withoutTime = await _admin.SendAsync(HttpMethod.Post, $"/{scene.Id}/publish", new { }, HttpStatusCode.Conflict);

        Assert.Equal([SceneEndpoints.SceneChanged], await ApiTestClient.ErrorCodesAsync(save));
        Assert.Equal([SceneEndpoints.SceneChanged], await ApiTestClient.ErrorCodesAsync(publish));
        Assert.Equal("first.webp", (await _admin.GetAsync(scene.Id)).Content.Background);
    }

    [Fact]
    public async Task AnArchivedSceneComesBackAsItWas()
    {
        var scene = await _admin.CreateAsync();

        Assert.Equal(SceneMapper.Archived, (await _admin.PostAsync(scene, "archive")).State);
        Assert.Equal(SceneMapper.Archived, (await _admin.ListedAsync(scene.Id)).State);
        Assert.Equal(SceneMapper.Draft, (await _admin.PostAsync(scene, "unarchive")).State);
        await _admin.SendAsync(HttpMethod.Post, $"/{Guid.NewGuid()}/archive", null, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task TheShortNameIsNewForEveryScene()
    {
        var name = new { en = "It Counting 1", vi = "Đếm" };

        var first = await _admin.CreateAsync(name);
        var second = await _admin.CreateAsync(name);
        var reserved = await _admin.CreateAsync(new { en = "Scenes", vi = "Cảnh" });
        var longName = await _admin.CreateAsync(new { en = $"{new string('a', 38)} b", vi = "a" });

        // A lesson of the test catalog has the name it-counting-1.
        Assert.Equal(("it-counting-1-2", "it-counting-1-3"), (first.Slug, second.Slug));
        Assert.NotEqual("scenes", reserved.Slug);
        Assert.InRange(longName.Slug.Length, 1, SceneSlugs.MaxLength);
    }

    [Fact]
    public async Task WrongRequestsAreRefusedWithTheirCode()
    {
        var scene = await _admin.CreateAsync();
        var path = $"/{scene.Id}/draft";

        await _admin.RefusedAsync(HttpMethod.Post, "", new { }, SceneContentRules.MissingName);
        await _admin.RefusedAsync(HttpMethod.Post, "", new { name = new { en = "Forest", vi = " " } }, SceneContentRules.MissingName);
        await _admin.RefusedAsync(HttpMethod.Put, path, new { scene.Name, scene.DraftUpdatedAt }, SceneContentRules.InvalidScene);
        await _admin.RefusedAsync(HttpMethod.Put, path, new { content = new { }, scene.Name, scene.DraftUpdatedAt }, SceneContentRules.InvalidScene);
        var longName = new { en = new string('x', 41), vi = "" };
        await _admin.RefusedAsync(HttpMethod.Put, path, new { scene.Content, name = longName, scene.DraftUpdatedAt }, SceneContentRules.NameTooLong);
        await _admin.SendAsync(HttpMethod.Post, $"/{scene.Id}/versions/1/restore", null, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task OnlyTwoHundredScenesFit()
    {
        var scene = await _admin.CreateAsync();
        try
        {
            await ApiTestClient.QueryDatabaseAsync(factory, async db =>
            {
                var free = SceneContentRules.MaxScenes - await db.Scenes.CountAsync(Token);
                db.Scenes.AddRange(Enumerable.Range(0, free).Select(number => new Scene
                {
                    Id = Guid.CreateVersion7(),
                    Slug = $"filler-{number}",
                    NameJson = SceneJson.Write(scene.Name),
                    DraftJson = SceneJson.Write(scene.Content),
                    DraftUpdatedAt = scene.DraftUpdatedAt,
                    CreatedAt = scene.DraftUpdatedAt,
                }));
                return await db.SaveChangesAsync(Token);
            });

            await _admin.RefusedAsync(HttpMethod.Post, "", new { name = SceneClient.NewName() }, SceneContentRules.TooManyScenes);
        }
        finally
        {
            await ApiTestClient.QueryDatabaseAsync(factory, db => db.Scenes.Where(filler => filler.Slug.StartsWith("filler-")).ExecuteDeleteAsync(CancellationToken.None));
        }
    }

    [Fact]
    public async Task OnlyAnAdminMayOpenThem()
    {
        using var author = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Author));
        using var reviewer = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer));
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        foreach (var client in new[] { author, reviewer, parent })
        {
            using var list = await client.GetAsync(SceneClient.Address, Token);
            using var publish = await client.PostAsync($"{SceneClient.Address}/{Guid.NewGuid()}/publish", null, Token);
            Assert.Equal((HttpStatusCode.Forbidden, HttpStatusCode.Forbidden), (list.StatusCode, publish.StatusCode));
        }
    }
}
