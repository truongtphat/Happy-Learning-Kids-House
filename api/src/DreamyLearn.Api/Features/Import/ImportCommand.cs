using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Media;

namespace DreamyLearn.Api.Features.Import;

public static class ImportCommand
{
    public static async Task<int> RunAsync(IServiceProvider services, string contentDirectory)
    {
        var catalogPath = Path.Combine(contentDirectory, "catalog.json");
        var catalog = JsonSerializer.Deserialize<CatalogFile>(File.ReadAllText(catalogPath))
            ?? throw new InvalidOperationException($"{catalogPath} is empty.");

        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var summary = await CatalogImporter.ImportAsync(
            db,
            catalog,
            lessonId => File.ReadAllText(Path.Combine(contentDirectory, "seed", lessonId, "lesson.json")),
            CancellationToken.None);
        var pictures = await ArtImporter.ImportAsync(
            db,
            scope.ServiceProvider.GetRequiredService<IMediaStorage>(),
            Path.Combine(contentDirectory, "art"),
            CancellationToken.None);

        var coloringPictures = await ArtCornerImporter.ImportAsync(
            db,
            scope.ServiceProvider.GetRequiredService<IMediaStorage>(),
            scope.ServiceProvider.GetRequiredService<ArtCornerPublisher>(),
            Path.Combine(contentDirectory, "art-corner"),
            CancellationToken.None);

        Console.WriteLine($"Imported {summary.Islands} islands, {summary.Levels} levels, {summary.Lessons} lessons, {pictures} pictures, {coloringPictures} coloring pictures.");
        return 0;
    }
}
