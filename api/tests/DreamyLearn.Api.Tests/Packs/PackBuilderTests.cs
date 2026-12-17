using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Packs;
using DreamyLearn.Api.Tests.Integration;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Packs;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class PackBuilderTests(PostgresApiFactory factory)
{
    private const string ImageStoredKey = "media/image/0190f2a0-0000-7000-8000-000000000001.webp";
    private const string ImageContent = "webp-bytes";

    [Fact]
    public async Task BuildWritesLessonImageManifestAtTheVersionFolder()
    {
        await PackTestData.AddImageAsync(factory, ImageStoredKey, ImageContent.Length);
        var (lesson, version) = await PackTestData.SeedVersionAsync(factory, PackTestData.ContentWithImage(PackTestData.LetterImageName));
        var storage = new RecordingMediaStorage();
        var reader = new FakePackSourceReader(new Dictionary<string, byte[]> { [ImageStoredKey] = Encoding.UTF8.GetBytes(ImageContent) });
        using var scope = factory.Services.CreateScope();
        var builder = new PackBuilder(scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>(), storage, reader);

        var result = await builder.BuildAsync(lesson, version, TestContext.Current.CancellationToken);

        var folder = $"packs/{lesson.Slug}/v1";
        Assert.Equal($"{folder}/manifest.json", result.PackUrl);
        Assert.Contains($"{folder}/{PackTestData.LetterImageName}", storage.Saved.Keys);
        Assert.Contains($"{folder}/lesson.json", storage.Saved.Keys);
        Assert.Equal(ImageContent, Encoding.UTF8.GetString(storage.Saved[$"{folder}/{PackTestData.LetterImageName}"]));
        var manifest = storage.Saved[$"{folder}/manifest.json"];
        Assert.Equal(Convert.ToHexString(SHA256.HashData(manifest)).ToLowerInvariant(), result.PackHash);
        Assert.Contains(lesson.Slug, Encoding.UTF8.GetString(storage.Saved[$"{folder}/lesson.json"]));
    }

    [Fact]
    public async Task MissingImageIsReportedByName()
    {
        var (lesson, version) = await PackTestData.SeedVersionAsync(factory, PackTestData.ContentWithImage("no-such-picture.webp"));
        using var scope = factory.Services.CreateScope();
        var builder = new PackBuilder(scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>(), new RecordingMediaStorage(), new FakePackSourceReader(new Dictionary<string, byte[]>()));

        var exception = await Assert.ThrowsAsync<PackBuildException>(() =>
            builder.BuildAsync(lesson, version, TestContext.Current.CancellationToken));

        Assert.Equal(PackErrorCodes.MissingMedia, exception.Code);
        Assert.Equal(409, exception.StatusCode);
        Assert.Equal(["no-such-picture.webp"], exception.MissingMedia);
    }

    [Fact]
    public async Task OversizePackIsRejected()
    {
        var oversizeKey = "media/image/0190f2a0-0000-7000-8000-000000000002.webp";
        await PackTestData.AddImageAsync(factory, oversizeKey, 900 * 1024);
        var (lesson, version) = await PackTestData.SeedVersionAsync(factory, PackTestData.ContentWithImage("0190f2a0-0000-7000-8000-000000000002.webp"));
        var reader = new FakePackSourceReader(new Dictionary<string, byte[]>());
        using var scope = factory.Services.CreateScope();
        var builder = new PackBuilder(scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>(), new RecordingMediaStorage(), reader);

        var exception = await Assert.ThrowsAsync<PackBuildException>(() =>
            builder.BuildAsync(lesson, version, TestContext.Current.CancellationToken));

        Assert.Equal(PackErrorCodes.PackTooLarge, exception.Code);
        Assert.Equal(409, exception.StatusCode);
    }

    [Fact]
    public async Task SecondBuildOfTheSameVersionIsRefused()
    {
        var (lesson, version) = await PackTestData.SeedVersionAsync(factory, "{}");
        version.PackUrl = $"packs/{lesson.Slug}/v1/manifest.json";
        using var scope = factory.Services.CreateScope();
        var builder = new PackBuilder(scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>(), new RecordingMediaStorage(), new FakePackSourceReader(new Dictionary<string, byte[]>()));

        var exception = await Assert.ThrowsAsync<PackBuildException>(() =>
            builder.BuildAsync(lesson, version, TestContext.Current.CancellationToken));

        Assert.Equal(PackErrorCodes.PackExists, exception.Code);
        Assert.Equal(409, exception.StatusCode);
    }
}
