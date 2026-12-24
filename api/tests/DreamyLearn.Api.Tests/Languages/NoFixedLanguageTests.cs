namespace DreamyLearn.Api.Tests.Languages;

public sealed class NoFixedLanguageTests
{
    private static readonly string[] _allowedFolders = ["/Features/Languages/", "/Migrations/", "/obj/", "/bin/"];

    [Fact]
    public void OnlyTheLanguageListNamesALanguage()
    {
        var source = Path.Combine(RepositoryFolder.Root(), "api", "src");

        var offenders = Directory.EnumerateFiles(source, "*.cs", SearchOption.AllDirectories)
            .Select(path => path.Replace('\\', '/'))
            .Where(path => !_allowedFolders.Any(path.Contains))
            .Where(path => File.ReadAllText(path).Contains("\"vi\"", StringComparison.Ordinal))
            .Select(Path.GetFileName);

        // Use SupportedLanguages instead.
        Assert.Empty(offenders);
    }
}
