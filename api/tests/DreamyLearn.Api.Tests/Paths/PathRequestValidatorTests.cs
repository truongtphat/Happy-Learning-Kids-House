using DreamyLearn.Api.Features.Paths;

namespace DreamyLearn.Api.Tests.Paths;

public sealed class PathRequestValidatorTests
{
    [Theory]
    [InlineData("A")]
    [InlineData("  Bài học cuối tuần của Bống  ")]
    [InlineData("Math & letters: week 1")]
    [InlineData("1234567890123456789012345678901234567890")]
    public void AcceptsKindNames(string title)
    {
        Assert.Empty(PathRequestValidator.Validate(new PathRequest(title, ["lesson-1"])));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("   ")]
    [InlineData("12345678901234567890123456789012345678901")]
    [InlineData("two\nlines")]
    [InlineData("<b>path</b>")]
    [InlineData("https://example.com")]
    [InlineData("see WWW.example.com")]
    public void RefusesEmptyLongAndLinkedNames(string? title)
    {
        Assert.Equal([PathRequestValidator.InvalidTitle], PathRequestValidator.Validate(new PathRequest(title, ["lesson-1"])));
    }

    [Theory]
    [InlineData(0, false)]
    [InlineData(1, true)]
    [InlineData(30, true)]
    [InlineData(31, false)]
    public void TakesOneToThirtyLessons(int count, bool valid)
    {
        var lessonIds = Enumerable.Range(0, count).Select(index => $"lesson-{index}").ToList();

        Assert.Equal(valid, PathRequestValidator.Validate(new PathRequest("Path", lessonIds)).Count == 0);
    }

    [Fact]
    public void RefusesMissingRepeatedAndEmptyLessons()
    {
        Assert.Equal([PathRequestValidator.InvalidLessons], PathRequestValidator.Validate(new PathRequest("Path", null)));
        Assert.Equal([PathRequestValidator.InvalidLessons], PathRequestValidator.Validate(new PathRequest("Path", ["a", "a"])));
        Assert.Equal([PathRequestValidator.InvalidLessons], PathRequestValidator.Validate(new PathRequest("Path", ["a", null!])));
    }
}
