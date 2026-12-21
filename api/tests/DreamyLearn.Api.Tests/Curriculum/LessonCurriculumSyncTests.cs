using DreamyLearn.Api.Features.Curriculum;

namespace DreamyLearn.Api.Tests.Curriculum;

public sealed class LessonCurriculumSyncTests
{
    [Fact]
    public void ParseReadsFrameworkLevelAndCode()
    {
        var result = LessonCurriculumSync.Parse(
            """{"curriculum":[{"framework":"vn-gdpt-2018","level":"grade-1","code":"GDPT-M1-NUM-COUNT-10"}]}""");

        var reference = Assert.Single(result);
        Assert.Equal(new CurriculumRef("vn-gdpt-2018", "math", "grade-1", "GDPT-M1-NUM-COUNT-10"), reference);
    }

    [Fact]
    public void ParseAcceptsSubjectAndGradeInsteadOfLevel()
    {
        var result = LessonCurriculumSync.Parse(
            """{"curriculum":[{"framework":"vn-gdpt-2018","subject":"math","grade":1,"code":"GDPT-M1-ADD-10"}]}""");

        Assert.Equal(new CurriculumRef("vn-gdpt-2018", "math", "grade-1", "GDPT-M1-ADD-10"), Assert.Single(result));
    }

    [Fact]
    public void ParseDropsDuplicatesAndIncompleteEntries()
    {
        var result = LessonCurriculumSync.Parse(
            """{"curriculum":[{"framework":"a","level":"l","code":"c"},{"framework":"a","level":"l","code":"c"},{"framework":"a","level":"l"},7]}""");

        Assert.Single(result);
    }

    [Theory]
    [InlineData("{}")]
    [InlineData("not json")]
    [InlineData("""{"curriculum":"x"}""")]
    [InlineData("[]")]
    public void ParseReturnsNothingForMissingOrBrokenInput(string json)
    {
        Assert.Empty(LessonCurriculumSync.Parse(json));
    }
}
