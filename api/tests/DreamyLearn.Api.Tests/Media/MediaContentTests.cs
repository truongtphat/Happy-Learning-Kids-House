using System.Net;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DreamyLearn.Api.Tests.Media;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class MediaContentTests(PostgresApiFactory factory)
{
    private const string MediaPath = "/staff/media";
    private static readonly HttpStatusCode[] _refusedStatuses = [HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden];

    [Fact]
    public async Task StoredFileComesBackWithItsNameTypeAndSafeHeaders()
    {
        using var root = new TempMediaRoot();
        using var rooted = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        using var author = await SignInAsync(rooted, StaffRole.Author);
        using var reviewer = await SignInAsync(rooted, StaffRole.Reviewer);
        var bytes = MediaTestFiles.Png();
        var cancellationToken = TestContext.Current.CancellationToken;

        var uploaded = await UploadAsync(author, bytes, "  Quả táo ");
        using var response = await reviewer.GetAsync(ContentPath(uploaded.Id), cancellationToken);
        using var list = await reviewer.GetAsync($"{MediaPath}?kind=image", cancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(bytes, await response.Content.ReadAsByteArrayAsync(cancellationToken));
        Assert.Equal("image/png", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("inline", response.Content.Headers.ContentDisposition?.DispositionType);
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
        Assert.True(response.Headers.CacheControl?.Private);
        var listed = Assert.Single(await ApiTestClient.ReadAsync<MediaAssetResponse[]>(list), asset => asset.Id == uploaded.Id);
        Assert.Equal("Quả táo", listed.Name);
        Assert.Equal("vi", listed.Locale);
    }

    [Fact]
    public async Task UnknownIdAndMissingFileAreNotFound()
    {
        using var root = new TempMediaRoot();
        using var rooted = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        using var author = await SignInAsync(rooted, StaffRole.Author);
        var uploaded = await UploadAsync(author, MediaTestFiles.Png(), "Gone");
        File.Delete(Path.Combine(root.Path, uploaded.R2Key));

        using var unknown = await author.GetAsync(ContentPath(Guid.NewGuid()), TestContext.Current.CancellationToken);
        using var missing = await author.GetAsync(ContentPath(uploaded.Id), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    [Fact]
    public async Task OnlyStaffCanReadAFile()
    {
        using var root = new TempMediaRoot();
        using var rooted = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        using var author = await SignInAsync(rooted, StaffRole.Author);
        var uploaded = await UploadAsync(author, MediaTestFiles.Png(), "Private");
        using var anonymous = ApiTestClient.CreateAnonymousClient(rooted);
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var anonymousRead = await anonymous.GetAsync(ContentPath(uploaded.Id), TestContext.Current.CancellationToken);
        using var parentRead = await parent.GetAsync(ContentPath(uploaded.Id), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, anonymousRead.StatusCode);
        Assert.Contains(parentRead.StatusCode, _refusedStatuses);
    }

    private async Task<HttpClient> SignInAsync(WebApplicationFactory<Program> host, StaffRole role) =>
        await StaffTestAccounts.SignInAsync(host, await StaffTestAccounts.SeedAsync(factory, role));

    private static async Task<MediaAssetResponse> UploadAsync(HttpClient client, byte[] bytes, string name)
    {
        using var form = MediaTestFiles.Upload("image", bytes, locale: "vi", name: name);
        using var response = await client.PostAsync(MediaPath, form, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await ApiTestClient.ReadAsync<MediaAssetResponse>(response);
    }

    private static string ContentPath(Guid id) => $"{MediaPath}/{id}/content";
}
