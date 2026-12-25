using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Tests.Media;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class ArtCornerTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private const string Address = "/staff/art-corner";

    private static readonly CrayonBox _bright = new("bright", new ArtName("Bright", "Rực rỡ"), ["#d8433b"], Shown: true);

    private static readonly int[] _sizes = [12, 48];

    private readonly TempMediaRoot _root = new();
    private WebApplicationFactory<Program> _host = null!;
    private HttpClient _admin = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    private string PublishedPath => Path.Combine(_root.Path, "packs", "art-corner", "art-corner.json");

    public async ValueTask InitializeAsync()
    {
        await ArtCornerTables.EmptyAsync(factory.Services);
        _host = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", _root.Path));
        _admin = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));
    }

    public async ValueTask DisposeAsync()
    {
        _admin.Dispose();
        await _host.DisposeAsync();
        _root.Dispose();
    }

    [Fact]
    public async Task ShownPicturesArePublishedInOrderAndHiddenOnesNever()
    {
        var fish = await AddAsync("Fish", "Cá");
        var rocket = await AddAsync("Rocket", "Tên lửa");
        var secret = await AddAsync("Secret", "Bí mật");
        await ShowAsync(fish.Id);
        await ShowAsync(rocket.Id);
        await SendAsync(HttpMethod.Put, "/pictures/order", new { ids = new[] { rocket.Id, secret.Id, fish.Id } }, HttpStatusCode.NoContent);
        await SaveKitAsync(_bright, _bright with { Id = "later", Shown = false });
        Assert.True((await ReadAsync()).HasUnpublishedChanges);
        Assert.Null((await ReadAsync()).PublishedAt);

        var published = await ApiTestClient.ReadAsync<ArtCornerResponse>(await SendAsync(HttpMethod.Post, "/publish", null, HttpStatusCode.OK));

        Assert.False(published.HasUnpublishedChanges);
        Assert.NotNull(published.PublishedAt);
        var text = await File.ReadAllTextAsync(PublishedPath, Token);
        Assert.DoesNotContain("Secret", text, StringComparison.Ordinal);
        Assert.DoesNotContain("later", text, StringComparison.Ordinal);
        var file = ArtCornerJson.Read<ArtCornerFile>(text);
        Assert.Equal(["Rocket", "Fish"], file.Pictures.Select(picture => picture.Name.En));
        Assert.All(file.Pictures, picture => Assert.True(File.Exists(Path.Combine(_root.Path, "packs", "art-corner", picture.Image))));
        Assert.Equal(["Rocket", "Secret", "Fish"], (await ReadAsync()).Pictures.Select(picture => picture.Name.En));
        Assert.False((await ReadAsync()).HasUnpublishedChanges);
    }

    [Fact]
    public async Task AChangeWaitsForTheNextPublish()
    {
        var fish = await AddAsync("Fish", "Cá");
        await ShowAsync(fish.Id);
        await SaveKitAsync(_bright);
        await SendAsync(HttpMethod.Post, "/publish", null, HttpStatusCode.OK);
        var before = await File.ReadAllTextAsync(PublishedPath, Token);

        await SendAsync(HttpMethod.Patch, $"/pictures/{fish.Id}", new { name = new ArtName("Blue fish", "Cá xanh") }, HttpStatusCode.OK);

        Assert.Equal(before, await File.ReadAllTextAsync(PublishedPath, Token));
        var changed = await ReadAsync();
        Assert.True(changed.HasUnpublishedChanges);
        Assert.Equal("Fish", Assert.Single(changed.Published!.Pictures).Name.En);
        Assert.Equal(("sea", true), (changed.Pictures[0].Theme, changed.Pictures[0].Shown));

        await SendAsync(HttpMethod.Delete, $"/pictures/{fish.Id}", null, HttpStatusCode.NoContent);
        await SendAsync(HttpMethod.Delete, $"/pictures/{fish.Id}", null, HttpStatusCode.NotFound);
        Assert.NotNull(await ApiTestClient.QueryDatabaseAsync(factory, db => db.MediaAssets.FirstOrDefaultAsync(asset => asset.Id == fish.MediaId, Token)));
    }

    [Fact]
    public async Task AFailedCopyKeepsTheOldFile()
    {
        var fish = await AddAsync("Fish", "Cá");
        await ShowAsync(fish.Id);
        await SaveKitAsync(_bright);
        await SendAsync(HttpMethod.Post, "/publish", null, HttpStatusCode.OK);
        var before = await File.ReadAllTextAsync(PublishedPath, Token);
        var rocket = await AddAsync("Rocket", "Tên lửa");
        await ShowAsync(rocket.Id);

        using (var scope = _host.Services.CreateScope())
        {
            var key = await scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>().MediaAssets
                .Where(asset => asset.Id == rocket.MediaId).Select(asset => asset.R2Key).SingleAsync(Token);
            await scope.ServiceProvider.GetRequiredService<IMediaStorage>().DeleteAsync(key, Token);
        }

        using var response = await _admin.PostAsync($"{Address}/publish", null, Token);

        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.Equal(before, await File.ReadAllTextAsync(PublishedPath, Token));
        Assert.True((await ReadAsync()).HasUnpublishedChanges);
    }

    [Fact]
    public async Task WrongRequestsAreRefusedWithTheirCode()
    {
        var fish = await AddAsync("Fish", "");

        await RefusedAsync(HttpMethod.Post, "/pictures", new { mediaId = Guid.NewGuid(), name = new ArtName("A", "B"), theme = "sea" }, ArtCornerRules.MediaNotFound);
        await RefusedAsync(HttpMethod.Post, "/pictures", new { mediaId = fish.MediaId }, ArtCornerRules.InvalidTheme);
        await RefusedAsync(HttpMethod.Patch, $"/pictures/{fish.Id}", new { shown = true }, ArtCornerRules.MissingName);
        await RefusedAsync(HttpMethod.Put, "/pictures/order", new { ids = new[] { fish.Id, fish.Id } }, ArtCornerRules.OrderMismatch);
        await RefusedAsync(HttpMethod.Put, "/pictures/order", new { }, ArtCornerRules.OrderMismatch);
        await RefusedAsync(HttpMethod.Post, "/publish", null, ArtCornerRules.NoVisibleBox);
        var incomplete = new { boxes = new object[] { new { id = "x", shown = true } }, sizes = new[] { 6, 12 } };
        await RefusedAsync(HttpMethod.Put, "/kit", incomplete, ArtCornerRules.MissingName, ArtCornerRules.NoVisibleBox);
        await SendAsync(HttpMethod.Patch, $"/pictures/{Guid.NewGuid()}", new { shown = false }, HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task OnlySixtyPicturesFit()
    {
        var first = await AddAsync("Fish", "Cá");
        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            db.ColoringPages.AddRange(Enumerable.Range(2, ArtCornerRules.MaxPictures - 1).Select(place => new ColoringPage
            {
                Id = Guid.CreateVersion7(),
                NameJson = """{"en":"","vi":""}""",
                Theme = "sea",
                MediaId = first.MediaId,
                Shown = false,
                Sort = place,
                UpdatedAt = DateTimeOffset.UtcNow,
            }));
            return await db.SaveChangesAsync(Token);
        });

        await RefusedAsync(HttpMethod.Post, "/pictures", new { mediaId = first.MediaId, theme = "sea" }, ArtCornerRules.TooManyPictures);
    }

    [Fact]
    public async Task OnlyAnAdminMayOpenIt()
    {
        using var author = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Author));
        using var reviewer = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer));
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        foreach (var client in new[] { author, reviewer, parent })
        {
            using var read = await client.GetAsync(Address, Token);
            using var publish = await client.PostAsync($"{Address}/publish", null, Token);
            Assert.Equal((HttpStatusCode.Forbidden, HttpStatusCode.Forbidden), (read.StatusCode, publish.StatusCode));
        }
    }

    private async Task<ColoringPictureResponse> AddAsync(string en, string vi)
    {
        using var upload = await _admin.PostAsync("/staff/media", MediaTestFiles.Upload("image", MediaTestFiles.Png()), Token);
        var media = await ApiTestClient.ReadAsync<MediaAssetResponse>(upload);
        using var added = await SendAsync(
            HttpMethod.Post,
            "/pictures",
            new { mediaId = media.Id, name = new ArtName(en, vi), theme = "sea" },
            HttpStatusCode.Created);
        var picture = await ApiTestClient.ReadAsync<ColoringPictureResponse>(added);
        Assert.False(picture.Shown);
        return picture;
    }

    private Task<HttpResponseMessage> ShowAsync(Guid id) => SendAsync(HttpMethod.Patch, $"/pictures/{id}", new { shown = true }, HttpStatusCode.OK);

    private Task<HttpResponseMessage> SaveKitAsync(params CrayonBox[] boxes) =>
        SendAsync(HttpMethod.Put, "/kit", new { boxes, sizes = _sizes }, HttpStatusCode.NoContent);

    private async Task<ArtCornerResponse> ReadAsync() =>
        await ApiTestClient.ReadAsync<ArtCornerResponse>(await SendAsync(HttpMethod.Get, "", null, HttpStatusCode.OK));

    private async Task RefusedAsync(HttpMethod method, string path, object? body, params string[] codes) =>
        Assert.Equal(codes, await ApiTestClient.ErrorCodesAsync(await SendAsync(method, path, body, HttpStatusCode.BadRequest)));

    private async Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, object? body, HttpStatusCode expected)
    {
        using var request = new HttpRequestMessage(method, Address + path) { Content = body is null ? null : JsonContent.Create(body) };
        var response = await _admin.SendAsync(request, Token);
        Assert.Equal(expected, response.StatusCode);
        return response;
    }
}

internal static class ArtCornerTables
{
    public static async Task EmptyAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        await db.ColoringPages.ExecuteDeleteAsync(TestContext.Current.CancellationToken);
        await db.ArtKits.ExecuteDeleteAsync(TestContext.Current.CancellationToken);
    }
}
