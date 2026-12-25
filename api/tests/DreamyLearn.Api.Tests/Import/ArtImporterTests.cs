using System.Net;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Import;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Packs;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Import;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class ArtImporterTests(PostgresApiFactory factory)
{
    private static readonly string _contentDirectory = FindContentDirectory();

    [Fact]
    public async Task PicturesAreAddedOnceAndMakeASeedLessonPublishable()
    {
        using var root = new TempMediaRoot();
        using var rooted = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        var fileCount = Directory.GetFiles(Path.Combine(_contentDirectory, "art"), "*.webp").Length;

        var firstRun = await ImportArtAsync(rooted);
        var idsAfterFirstRun = await PictureIdsAsync();
        await ImportArtAsync(rooted);

        Assert.Equal(fileCount, firstRun);
        Assert.Equal(fileCount, idsAfterFirstRun.Count);
        Assert.Equal(idsAfterFirstRun, await PictureIdsAsync());
        Assert.True(File.Exists(Path.Combine(root.Path, "media", "image", "apple.webp")));

        var lessonJson = await File.ReadAllTextAsync(Path.Combine(_contentDirectory, "seed", "math-count-01", "lesson.json"), TestContext.Current.CancellationToken);
        var (lesson, _) = await PackTestData.SeedVersionAsync(factory, lessonJson);
        using var client = await StaffTestAccounts.SignInAsync(rooted, await StaffTestAccounts.SeedAsync(factory, StaffRole.Author));
        using var response = await client.GetAsync($"/staff/lessons/{lesson.Id}/versions/1/pack-check", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var check = await ApiTestClient.ReadAsync<PackCheckResponse>(response);
        Assert.Empty(check.MissingMedia);
        Assert.True(check.Ok);
    }

    private static async Task<int> ImportArtAsync(WebApplicationFactory<Program> host)
    {
        using var scope = host.Services.CreateScope();
        return await ArtImporter.ImportAsync(
            scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>(),
            scope.ServiceProvider.GetRequiredService<IMediaStorage>(),
            Path.Combine(_contentDirectory, "art"),
            TestContext.Current.CancellationToken);
    }

    private async Task<List<Guid>> PictureIdsAsync()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        return await db.MediaAssets
            .InLibrary()
            .Where(asset => asset.Name != null && asset.R2Key.EndsWith(".webp"))
            .OrderBy(asset => asset.Id)
            .Select(asset => asset.Id)
            .ToListAsync(TestContext.Current.CancellationToken);
    }

    private static string FindContentDirectory()
    {
        for (var folder = new DirectoryInfo(AppContext.BaseDirectory); folder is not null; folder = folder.Parent)
        {
            var candidate = Path.Combine(folder.FullName, "content");
            if (File.Exists(Path.Combine(candidate, "catalog.json")))
            {
                return candidate;
            }
        }

        throw new DirectoryNotFoundException("The repository's content folder was not found above the test output.");
    }
}
