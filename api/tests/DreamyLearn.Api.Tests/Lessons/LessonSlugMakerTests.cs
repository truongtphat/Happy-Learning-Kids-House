using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Languages;

namespace DreamyLearn.Api.Tests.Lessons;

public sealed partial class LessonSlugMakerTests
{
    [Theory]
    [InlineData("My family", "my-family")]
    [InlineData("  Count to 10!  ", "count-to-10")]
    [InlineData("Café & crème", "cafe-creme")]
    [InlineData("Đồ ăn", "do-an")]
    [InlineData("../etc/passwd", "etc-passwd")]
    [InlineData("数字", "lesson")]
    [InlineData("!!!", "lesson")]
    public void MakesAReadableName(string title, string expected) =>
        Assert.Equal(expected, LessonSlugMaker.BaseFrom(title));

    [Fact]
    public void ALongTitleIsShortenedAndStaysValidWithANumber()
    {
        var name = LessonSlugMaker.BaseFrom(string.Concat(Enumerable.Repeat("a long title ", 10)));

        var numbered = LessonSlugMaker.FirstFree(name, new HashSet<string> { name });

        Assert.All([name, numbered], slug =>
        {
            Assert.InRange(slug.Length, 1, LessonSlugMaker.MaxLength);
            Assert.Matches(ValidName(), slug);
        });
        Assert.EndsWith("-2", numbered, StringComparison.Ordinal);
    }

    [Fact]
    public void TakesTheFirstFreeNumber() =>
        Assert.Equal("colours-4", LessonSlugMaker.FirstFree("colours", new HashSet<string> { "colours", "colours-2", "colours-3", "colours-5" }));

    [Fact]
    public void NeverUsesAReservedName()
    {
        var file = Path.Combine(RepositoryFolder.Root(), "packages", "lesson-schema", "src", "reserved-ids.ts");
        var list = ReservedList().Match(File.ReadAllText(file)).Groups[1].Value;
        var reserved = QuotedName().Matches(list).Select(match => match.Groups[1].Value).ToList();

        Assert.NotEmpty(reserved);
        Assert.All(reserved, name => Assert.Equal($"{name}-2", LessonSlugMaker.FirstFree(name, new HashSet<string>())));
    }

    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex ValidName();

    [GeneratedRegex(@"RESERVED_IDS[^=]*=\s*\[([^\]]*)\]")]
    private static partial Regex ReservedList();

    [GeneratedRegex("'([^']+)'")]
    private static partial Regex QuotedName();
}
