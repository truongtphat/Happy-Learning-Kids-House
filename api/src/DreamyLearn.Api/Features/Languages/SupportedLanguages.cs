namespace DreamyLearn.Api.Features.Languages;

// The same list as packages/language; a test compares it with the apps' text files.
public static class SupportedLanguages
{
    public static IReadOnlyList<string> All { get; } = ["en", "vi"];

    /// <summary>The one that a text always has.</summary>
    public static string Default => All[0];

    public static bool Contains(string? code) => code is not null && All.Contains(code, StringComparer.Ordinal);
}
