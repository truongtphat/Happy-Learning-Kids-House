using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Tests.Languages;

public sealed class SupportedLanguagesTests
{
    [Theory]
    [InlineData("en", true)]
    [InlineData("vi", true)]
    [InlineData("VI", false)]
    [InlineData("fr", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void KnowsTheListAndNothingElse(string? code, bool expected)
    {
        Assert.Equal(expected, SupportedLanguages.Contains(code));
    }

    [Fact]
    public void MatchesTheTextFilesOfTheKidsApp()
    {
        var files = Directory.GetFiles(Path.Combine(RepositoryFolder.Root(), "apps", "kids", "src", "locales"), "*.json");

        Assert.Equal(files.Select(Path.GetFileNameWithoutExtension).Order(), SupportedLanguages.All.Order());
    }
}
