using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

// An admin working on scenes, with pictures of any size in the media library.
internal sealed class SceneClient(HttpClient admin, WebApplicationFactory<Program> host) : IDisposable
{
    public const string Address = "/staff/scenes";

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public static async Task<SceneClient> SignInAsync(PostgresApiFactory factory, WebApplicationFactory<Program> host) =>
        new(await StaffTestAccounts.SignInAsync(host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin)), host);

    public void Dispose() => admin.Dispose();

    // Names are new for each test, because the tests share one database.
    public static object NewName(string start = "Forest") => new { en = $"{start} {UniqueText.Letters()}"[..30], vi = "Khu rừng" };

    public async Task<SceneResponse> CreateAsync(object? name = null, Guid? copyOf = null) =>
        await ReadAsync(await SendAsync(HttpMethod.Post, "", new { name = name ?? NewName(), copyOf }, HttpStatusCode.Created));

    public async Task<SceneResponse> GetAsync(Guid id) => await ReadAsync(await SendAsync(HttpMethod.Get, $"/{id}", null, HttpStatusCode.OK));

    public async Task<SceneListItem> ListedAsync(Guid id)
    {
        using var response = await SendAsync(HttpMethod.Get, "", null, HttpStatusCode.OK);
        return Assert.Single(await ApiTestClient.ReadAsync<List<SceneListItem>>(response), scene => scene.Id == id);
    }

    public async Task<SceneResponse> SaveAsync(SceneResponse scene, SceneContent content) =>
        await ReadAsync(await SendAsync(HttpMethod.Put, $"/{scene.Id}/draft", Draft(scene, content), HttpStatusCode.OK));

    public async Task<SceneResponse> PublishAsync(SceneResponse scene) =>
        await ReadAsync(await SendAsync(HttpMethod.Post, $"/{scene.Id}/publish", new { scene.DraftUpdatedAt }, HttpStatusCode.OK));

    public async Task<HttpStatusCode> TryPublishAsync(SceneResponse scene)
    {
        using var response = await admin.PostAsJsonAsync($"{Address}/{scene.Id}/publish", new { scene.DraftUpdatedAt }, Token);
        return response.StatusCode;
    }

    public async Task<SceneResponse> PostAsync(SceneResponse scene, string action) =>
        await ReadAsync(await SendAsync(HttpMethod.Post, $"/{scene.Id}/{action}", null, HttpStatusCode.OK));

    // A scene that children can see, with one picture.
    public async Task<SceneResponse> CreatePublishedAsync()
    {
        var scene = await CreateAsync();
        return await PublishAsync(await SaveAsync(scene, scene.Content with { Background = await AddPictureAsync() }));
    }

    /// <param name="place"><c>islands/{id}</c> or <c>lessons/{id}</c>.</param>
    /// <param name="sceneId">The scene, or null for none.</param>
    /// <param name="expected">The status the API must answer.</param>
    public async Task<HttpResponseMessage> ChooseAsync(string place, Guid? sceneId, HttpStatusCode expected = HttpStatusCode.OK)
    {
        var response = await admin.PutAsJsonAsync($"/staff/{place}/scene", new { sceneId }, Token);
        Assert.Equal(expected, response.StatusCode);
        return response;
    }

    public async Task<StaffIslandResponse> IslandAsync(Guid id) =>
        Assert.Single((await admin.GetFromJsonAsync<List<StaffIslandResponse>>("/staff/islands", Token))!, island => island.Id == id);

    public static object Draft(SceneResponse scene, SceneContent content) => new { content, name = scene.Name, scene.DraftUpdatedAt };

    public async Task<string> AddPictureAsync(int bytes = 64)
    {
        var name = $"{Guid.NewGuid():D}.webp";
        var key = $"media/image/{name}";
        using var scope = host.Services.CreateScope();
        using var content = new MemoryStream(new byte[bytes]);
        await scope.ServiceProvider.GetRequiredService<IMediaStorage>().SaveAsync(key, content, "image/webp", Token);
        await ApiTestClient.QueryDatabaseAsync(host, db =>
        {
            db.MediaAssets.Add(new MediaAsset { Id = Guid.CreateVersion7(), R2Key = key, Kind = MediaKind.Image, Bytes = bytes });
            return db.SaveChangesAsync(Token);
        });
        return name;
    }

    public async Task RefusedAsync(HttpMethod method, string path, object? body, params string[] codes) =>
        Assert.Equal(codes, await ApiTestClient.ErrorCodesAsync(await SendAsync(method, path, body, HttpStatusCode.BadRequest)));

    public async Task<HttpResponseMessage> SendAsync(HttpMethod method, string path, object? body, HttpStatusCode expected)
    {
        using var request = new HttpRequestMessage(method, Address + path) { Content = body is null ? null : JsonContent.Create(body) };
        var response = await admin.SendAsync(request, Token);
        Assert.Equal(expected, response.StatusCode);
        return response;
    }

    private static async Task<SceneResponse> ReadAsync(HttpResponseMessage response)
    {
        using (response)
        {
            return await ApiTestClient.ReadAsync<SceneResponse>(response);
        }
    }
}
