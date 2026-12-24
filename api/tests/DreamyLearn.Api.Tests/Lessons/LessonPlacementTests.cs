using System.Text.Json;
using DreamyLearn.Api.Features.Import;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Languages;

namespace DreamyLearn.Api.Tests.Lessons;

public sealed class LessonPlacementTests
{
    private static readonly LessonPlace _vietnamese = new("ban-chu", "language", 4, "vi");
    private static readonly LessonPlace _math = new("count", "math", 2, null);

    [Fact]
    public void TheFirstContentFits()
    {
        Assert.True(Fits(LessonPlacement.FirstContent(_vietnamese), _vietnamese));
        Assert.True(Fits(LessonPlacement.FirstContent(_math), _math));
        Assert.False(JsonElement.Parse(LessonPlacement.FirstContent(_math)).TryGetProperty("contentLanguage", out _));
    }

    [Theory]
    [InlineData("""{"lessonId":"other","contentLanguage":"vi"}""")]
    [InlineData("""{"lessonId":5,"contentLanguage":"vi"}""")]
    [InlineData("""{"island":"math","contentLanguage":"vi"}""")]
    [InlineData("""{"level":3,"contentLanguage":"vi"}""")]
    [InlineData("""{"level":"4","contentLanguage":"vi"}""")]
    [InlineData("""{"level":4.5,"contentLanguage":"vi"}""")]
    [InlineData("""{"contentLanguage":"en"}""")]
    [InlineData("""{"contentLanguage":["vi"]}""")]
    [InlineData("{}")]
    public void AnotherPlaceDoesNotFit(string content) => Assert.False(Fits(content, _vietnamese));

    [Fact]
    public void ASubjectHasNoLanguage()
    {
        Assert.False(Fits("""{"contentLanguage":"vi"}""", _math));
        Assert.True(Fits("""{"contentLanguage":null}""", _math));
    }

    [Fact]
    public void AnUnfinishedDraftMayLeaveFieldsOut() => Assert.True(Fits("""{"contentLanguage":"vi"}""", _vietnamese));

    [Fact]
    public void EveryLessonInTheRepositoryFitsItsLevel()
    {
        var content = Path.Combine(RepositoryFolder.Root(), "content");
        var catalog = JsonSerializer.Deserialize<CatalogFile>(File.ReadAllText(Path.Combine(content, "catalog.json")))!;
        var lessons = catalog.Islands
            .SelectMany(island => (island.Levels ?? []).SelectMany((level, sort) => level.Lessons
                .Select(lesson => new LessonPlace(lesson.LessonId, island.Id, sort + 1, level.ContentLanguage))))
            .ToList();

        Assert.NotEmpty(lessons);
        Assert.All(lessons, place => Assert.True(Fits(File.ReadAllText(Path.Combine(content, "seed", place.LessonId, "lesson.json")), place)));
    }

    private static bool Fits(string content, LessonPlace place) => LessonPlacement.Fits(JsonElement.Parse(content), place);
}
