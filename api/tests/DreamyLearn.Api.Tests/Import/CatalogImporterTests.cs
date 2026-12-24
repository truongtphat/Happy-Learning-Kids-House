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
    public async Task ImportingStoresTheLanguageALevelTeaches()
    {
        var catalog = BuildCatalog("taught-lesson");
        var island = catalog.Islands[0];
        var level = island.Levels![0] with { ContentLanguage = "vi" };
        catalog = new CatalogFile([island with { Id = "taught-island", Levels = [level] }]);

        await ImportAsync(catalog);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var stored = await db.Islands.Include(candidate => candidate.Levels).SingleAsync(candidate => candidate.Slug == "taught-island", TestContext.Current.CancellationToken);
        Assert.Equal("vi", Assert.Single(stored.Levels).ContentLanguage);
    }

    [Fact]
    public async Task ImportingCreatesOneTagPerCodeAndLinksEachLessonOnce()
    {
        var catalog = BuildCatalog("tag-lesson-a", "tag-lesson-b");
        const string content = """{"curriculum":[{"framework":"vn-gdpt-2018","level":"grade-1","code":"IMPORT-TEST-TAG"}]}""";

        await ImportAsync(catalog, content);
        await ImportAsync(catalog, content);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var tag = await db.CurriculumTags.SingleAsync(candidate => candidate.Code == "IMPORT-TEST-TAG", TestContext.Current.CancellationToken);
        Assert.Equal("math", tag.Subject);
        Assert.Equal(2, await db.LessonCurriculums.CountAsync(link => link.CurriculumTagId == tag.Id, TestContext.Current.CancellationToken));
    }

    [Fact]
    public async Task ReimportingWithoutATagRemovesItsLink()
    {
        var catalog = BuildCatalog("untag-lesson");
        await ImportAsync(catalog, """{"curriculum":[{"framework":"cambridge-yle","level":"pre-a1-starters","code":"IMPORT-TEST-UNTAG"}]}""");

        await ImportAsync(catalog, "{}");

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var tag = await db.CurriculumTags.SingleAsync(candidate => candidate.Code == "IMPORT-TEST-UNTAG", TestContext.Current.CancellationToken);
        Assert.Equal(0, await db.LessonCurriculums.CountAsync(link => link.CurriculumTagId == tag.Id, TestContext.Current.CancellationToken));
    }

    [Fact]
    public async Task IslandsGetTheirRealNamesAlsoWhenImportedEarlier()
    {
        var catalog = new CatalogFile([new CatalogFileIsland("logic", "coming-soon", null)]);
        await ImportAsync(catalog);
        await SetIslandNameAsync("logic", """{"en":"logic","vi":"logic"}""");

        await ImportAsync(catalog);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var island = await db.Islands.AsNoTracking().SingleAsync(candidate => candidate.Slug == "logic", TestContext.Current.CancellationToken);
        using var name = JsonDocument.Parse(island.NameJson);
        Assert.Equal("Logic", name.RootElement.GetProperty("en").GetString());
        Assert.Equal("Tư duy", name.RootElement.GetProperty("vi").GetString());
    }

    [Fact]
    public void RejectsALessonIdUsedTwice()
    {
        var catalog = BuildCatalog("dup-lesson", "dup-lesson");

        Assert.Throws<InvalidOperationException>(() => CatalogImporter.EnsureLessonSlugsAreUnique(catalog));
    }

    [Fact]
    public async Task ALessonOfAnotherLevelStopsTheImportAndNothingMoves()
    {
        await ImportAsync(BuildCatalog("settled-lesson"));
        var island = BuildCatalog("settled-lesson").Islands[0] with { Id = "other-island" };

        var problem = await Assert.ThrowsAsync<InvalidOperationException>(() => ImportAsync(new CatalogFile([island])));

        Assert.Contains("settled-lesson", problem.Message, StringComparison.Ordinal);
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        Assert.False(await db.Islands.AnyAsync(candidate => candidate.Slug == "other-island", TestContext.Current.CancellationToken));
    }

    private async Task SetIslandNameAsync(string slug, string nameJson)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        await db.Islands
            .Where(island => island.Slug == slug)
            .ExecuteUpdateAsync(update => update.SetProperty(island => island.NameJson, nameJson), TestContext.Current.CancellationToken);
    }

    private async Task ImportAsync(CatalogFile catalog, string lessonJson = "{}")
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        await CatalogImporter.ImportAsync(db, catalog, _ => lessonJson, TestContext.Current.CancellationToken);
    }

    private static CatalogFile BuildCatalog(params string[] lessonIds)
    {
        var title = JsonElement.Parse("""{"en":"T","vi":"T"}""");
        var lessons = lessonIds.Select(id => new CatalogFileLesson(id, 1, title)).ToList();
        return new CatalogFile([new CatalogFileIsland(IslandId, "live", [new CatalogFileLevel("l1", title, lessons)])]);
    }
}
