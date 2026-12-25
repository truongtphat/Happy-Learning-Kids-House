using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Tests.Languages;

namespace DreamyLearn.Api.Tests.Catalog;

public sealed class CatalogMapperTests
{
    private const string EnglishViTitle = """{"en":"Words","vi":"Tu"}""";

    private static readonly Dictionary<Guid, CatalogSceneResponse> _noScenes = [];

    [Fact]
    public void OrdersIslandsLevelsAndLessonsBySort()
    {
        var laterIsland = CreateIsland("later", sort: 2);
        var earlierIsland = CreateIsland("earlier", sort: 1);
        var laterLevel = CreateLevel(sort: 2);
        var earlierLevel = CreateLevel(sort: 1);
        laterLevel.Lessons.Add(CreateLesson("late", sort: 2, version: 1));
        laterLevel.Lessons.Add(CreateLesson("early", sort: 1, version: 1));
        earlierLevel.Lessons.Add(CreateLesson("only", sort: 1, version: 1));
        laterIsland.Levels.Add(laterLevel);
        laterIsland.Levels.Add(earlierLevel);
        earlierIsland.Levels.Add(CreateLevel(sort: 1, lessonSlug: "first-island"));

        var response = CatalogMapper.ToResponse([laterIsland, earlierIsland], _noScenes);

        Assert.Equal(["earlier", "later"], response.Islands.Select(island => island.Id));
        Assert.Equal(
            [earlierLevel.Id.ToString("N"), laterLevel.Id.ToString("N")],
            response.Islands[1].Levels.Select(level => level.Id));
        Assert.Equal(["early", "late"], response.Islands[1].Levels[1].Lessons.Select(lesson => lesson.LessonId));
    }

    [Fact]
    public void NamesTheTaughtLanguageOnlyForLevelsThatHaveOne()
    {
        var island = CreateIsland("language", sort: 1);
        var english = CreateLevel(sort: 1, lessonSlug: "english");
        var vietnamese = CreateLevel(sort: 2, lessonSlug: "vietnamese");
        vietnamese.ContentLanguage = "vi";
        island.Levels.Add(english);
        island.Levels.Add(vietnamese);

        var levels = CatalogMapper.ToResponse([island], _noScenes).Islands[0].Levels;

        Assert.Equal("vi", levels[1].ContentLanguage);
        Assert.DoesNotContain("contentLanguage", JsonSerializer.Serialize(levels[0], JsonSerializerOptions.Web), StringComparison.Ordinal);
    }

    // packages/lesson-schema/src/catalog-examples.test.ts proves that the apps accept the same file.
    [Fact]
    public void WritesTheScenesAsTheAppsReadThem()
    {
        const string title = """{"en":"Words","vi":"Từ"}""";
        var forest = Guid.NewGuid();
        var farm = Guid.NewGuid();
        var level = CreateLevel(sort: 1, titleJson: """{"en":"Level one","vi":"Cấp một"}""");
        level.Id = Guid.Parse("0193f3a0000070008000000000000001");
        var lesson = CreateLesson("own-scene", sort: 1, version: 1, title);
        lesson.SceneId = farm;
        level.Lessons.Add(lesson);
        level.Lessons.Add(CreateLesson("island-scene", sort: 2, version: 1, title));
        var island = CreateIsland("language", sort: 1);
        island.SceneId = forest;
        island.Levels.Add(level);

        var response = CatalogMapper.ToResponse(
            [island, CreateIsland("math", sort: 2, IslandStatus.ComingSoon)],
            new Dictionary<Guid, CatalogSceneResponse> { [forest] = new("forest", 5), [farm] = new("farm", 2) });

        var expected = File.ReadAllText(Path.Combine(
            RepositoryFolder.Root(), "packages", "lesson-schema", "src", "testing", "catalogs", "from-the-api.json"));
        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(expected), JsonSerializer.SerializeToNode(response, JsonSerializerOptions.Web)));
    }

    [Fact]
    public void ExcludesLessonsWithoutAPublishedVersion()
    {
        var island = CreateIsland("language", sort: 1);
        var level = CreateLevel(sort: 1);
        level.Lessons.Add(CreateLesson("draft-only", sort: 1, version: null));
        level.Lessons.Add(CreateLesson("published", sort: 2, version: 3));
        island.Levels.Add(level);

        var response = CatalogMapper.ToResponse([island], _noScenes);

        var lesson = Assert.Single(response.Islands[0].Levels[0].Lessons);
        Assert.Equal("published", lesson.LessonId);
        Assert.Equal(3, lesson.Version);
    }

    [Fact]
    public void DropsLevelsWithNoPublishedLessons()
    {
        var island = CreateIsland("language", sort: 1);
        var emptyLevel = CreateLevel(sort: 1);
        emptyLevel.Lessons.Add(CreateLesson("draft", sort: 1, version: null));
        var publishedLevel = CreateLevel(sort: 2, lessonSlug: "ready");
        island.Levels.Add(emptyLevel);
        island.Levels.Add(publishedLevel);

        var response = CatalogMapper.ToResponse([island], _noScenes);

        var level = Assert.Single(response.Islands[0].Levels);
        Assert.Equal(publishedLevel.Id.ToString("N"), level.Id);
    }

    [Fact]
    public void ComingSoonIslandHasNoLevels()
    {
        var island = CreateIsland("math", sort: 1, status: IslandStatus.ComingSoon);
        island.Levels.Add(CreateLevel(sort: 1, lessonSlug: "hidden"));

        var response = CatalogMapper.ToResponse([island], _noScenes);

        var result = Assert.Single(response.Islands);
        Assert.Equal("coming_soon", result.Status);
        Assert.Empty(result.Levels);
    }

    [Fact]
    public void MapsTitlesFromJson()
    {
        var island = CreateIsland("language", sort: 1);
        var level = CreateLevel(sort: 1, titleJson: """{"en":"Level one","vi":"Cap mot"}""");
        level.Lessons.Add(CreateLesson("hello", sort: 1, version: 1, titleJson: EnglishViTitle));
        island.Levels.Add(level);

        var response = CatalogMapper.ToResponse([island], _noScenes);

        var mappedLevel = Assert.Single(response.Islands[0].Levels);
        Assert.Equal("Level one", mappedLevel.Title.En);
        Assert.Equal("Cap mot", mappedLevel.Title.Vi);
        var lesson = Assert.Single(mappedLevel.Lessons);
        Assert.Equal("Words", lesson.Title.En);
        Assert.Equal("Tu", lesson.Title.Vi);
    }

    [Fact]
    public void RejectsInvalidTitleJson()
    {
        var island = CreateIsland("language", sort: 1);
        var level = CreateLevel(sort: 1);
        level.Lessons.Add(CreateLesson("broken", sort: 1, version: 1, titleJson: "not json"));
        island.Levels.Add(level);

        Assert.Throws<InvalidOperationException>(() => CatalogMapper.ToResponse([island], _noScenes));
    }

    [Fact]
    public void AlwaysSchemaVersionOne()
    {
        var response = CatalogMapper.ToResponse([], _noScenes);

        Assert.Equal(1, response.SchemaVersion);
    }

    private static Island CreateIsland(
        string slug,
        int sort,
        IslandStatus status = IslandStatus.Live) => new()
        {
            Id = Guid.NewGuid(),
            Slug = slug,
            Sort = sort,
            Color = "#ffffff",
            NameJson = EnglishViTitle,
            Status = status,
        };

    private static Level CreateLevel(int sort, string? lessonSlug = null, string titleJson = EnglishViTitle)
    {
        var level = new Level
        {
            Id = Guid.NewGuid(),
            IslandId = Guid.NewGuid(),
            Sort = sort,
            TitleJson = titleJson,
        };
        if (lessonSlug is not null)
        {
            level.Lessons.Add(CreateLesson(lessonSlug, sort: 1, version: 1));
        }

        return level;
    }

    private static Lesson CreateLesson(string slug, int sort, int? version, string titleJson = EnglishViTitle) => new()
    {
        Id = Guid.NewGuid(),
        LevelId = Guid.NewGuid(),
        Slug = slug,
        Sort = sort,
        TitleJson = titleJson,
        CurrentPublishedVersion = version,
    };
}
