using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Import;
using DreamyLearn.Api.Tests.Integration;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Import;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class CatalogImporterTests(PostgresApiFactory factory)
{
    private const string IslandId = "import-island";
    private const string LessonId = "import-lesson-01";

    [Fact]
    public async Task ImportingTwiceCreatesEachRowOnceAndPublishesTheLesson()
    {
        var catalog = BuildCatalog(LessonId, LessonId + "-b");

        await ImportAsync(catalog);
        await ImportAsync(catalog);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var lessons = await db.Lessons.Where(lesson => lesson.Slug.StartsWith("import-lesson")).ToListAsync(TestContext.Current.CancellationToken);
        Assert.Equal(2, lessons.Count);
        Assert.All(lessons, lesson => Assert.Equal(1, lesson.CurrentPublishedVersion));
        Assert.Equal(2, await db.LessonVersions.CountAsync(version => lessons.Select(lesson => lesson.Id).Contains(version.LessonId), TestContext.Current.CancellationToken));
        Assert.Equal(1, await db.Islands.CountAsync(island => island.Slug == IslandId, TestContext.Current.CancellationToken));
    }

    [Fact]
    public void RejectsALessonIdUsedTwice()
    {
        var catalog = BuildCatalog("dup-lesson", "dup-lesson");

        Assert.Throws<InvalidOperationException>(() => CatalogImporter.EnsureLessonSlugsAreUnique(catalog));
    }

    private async Task ImportAsync(CatalogFile catalog)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        await CatalogImporter.ImportAsync(db, catalog, _ => "{}", TestContext.Current.CancellationToken);
    }

    private static CatalogFile BuildCatalog(params string[] lessonIds)
    {
        var title = JsonDocument.Parse("""{"en":"T","vi":"T"}""").RootElement.Clone();
        var lessons = lessonIds.Select(id => new CatalogFileLesson(id, 1, title)).ToList();
        return new CatalogFile([new CatalogFileIsland(IslandId, "live", [new CatalogFileLevel("l1", title, lessons)])]);
    }
}
