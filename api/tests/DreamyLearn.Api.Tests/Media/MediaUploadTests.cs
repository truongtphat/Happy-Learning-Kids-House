using System.Net;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Media;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class MediaUploadTests(PostgresApiFactory factory)
{
    private const string MediaPath = "/staff/media";

    [Fact]
    public async Task ValidPngUploadCreatesAnAssetRowAndAFile()
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, author);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var response = await client.PostAsync(
            MediaPath,
            MediaTestFiles.Upload("image", MediaTestFiles.Png(), "picture.png", locale: "en"),
            cancellationToken);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var uploaded = await ApiTestClient.ReadAsync<MediaAssetResponse>(response);
        Assert.Equal("image", uploaded.Kind);
        Assert.StartsWith("media/image/", uploaded.R2Key, StringComparison.Ordinal);
        Assert.EndsWith(".png", uploaded.R2Key, StringComparison.Ordinal);
        Assert.False(uploaded.R2Key.Contains("picture", StringComparison.Ordinal));
        Assert.True(File.Exists(Path.Combine(Path.GetFullPath(LocalMediaStorage.DefaultRoot), uploaded.R2Key)));

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var row = await db.MediaAssets.AsNoTracking().FirstAsync(asset => asset.Id == uploaded.Id, cancellationToken);
        Assert.Equal(MediaKind.Image, row.Kind);
        Assert.Equal("en", row.Locale);
        Assert.Equal(uploaded.R2Key, row.R2Key);
    }

    [Fact]
    public async Task OversizedImageIsRefused()
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, author);
        var oversized = MediaTestFiles.Png((int)MediaRequestValidator.MaxImageBytes + 1);

        using var response = await client.PostAsync(
            MediaPath,
            MediaTestFiles.Upload("image", oversized, "big.png"),
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        Assert.Contains("file_too_large", await ApiTestClient.ErrorCodesAsync(response));
    }

    [Theory]
    [InlineData("application/json", "{}")]
    [InlineData("multipart/form-data; boundary=x", "--x\r\nContent-Disposition: form-data; name=\"kind\"\r\n\r\nima")]
    [InlineData("multipart/form-data", "no boundary")]
    public async Task ABodyThatIsNoCompleteFormIsRefused(string contentType, string body)
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, author);
        using var content = new StringContent(body);
        content.Headers.ContentType = System.Net.Http.Headers.MediaTypeHeaderValue.Parse(contentType);

        using var response = await client.PostAsync(MediaPath, content, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["unsupported_media"], await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task HtmlNamedAsPngIsRefused()
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, author);

        using var response = await client.PostAsync(
            MediaPath,
            MediaTestFiles.Upload("image", MediaTestFiles.Html(), "trick.png"),
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("unsupported_media", await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task ImageBytesSentAsAudioAreRefused()
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, author);

        using var response = await client.PostAsync(
            MediaPath,
            MediaTestFiles.Upload("audio", MediaTestFiles.Png(), "sound.ogg"),
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("unsupported_media", await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task ListFiltersByKind()
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, author);
        var cancellationToken = TestContext.Current.CancellationToken;
        using var upload = await client.PostAsync(
            MediaPath,
            MediaTestFiles.Upload("audio", MediaTestFiles.Ogg(), "clip.ogg"),
            cancellationToken);
        Assert.Equal(HttpStatusCode.Created, upload.StatusCode);

        using var response = await client.GetAsync($"{MediaPath}?kind=audio", cancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var listed = await ApiTestClient.ReadAsync<MediaAssetResponse[]>(response);
        Assert.NotEmpty(listed);
        Assert.All(listed, asset => Assert.Equal("audio", asset.Kind));
        Assert.True(listed.Length <= MediaRequestValidator.MaxListedMedia);
    }
}
