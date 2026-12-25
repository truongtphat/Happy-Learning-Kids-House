using System.Globalization;
using System.Text;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

/// <summary>Compares words without accents and capitals, so "dem den muoi" finds "Đếm đến mười".</summary>
public static class SearchText
{
    public static IReadOnlyList<string> WordsOf(string? search) =>
        Fold(search ?? string.Empty).Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    public static bool Contains(string text, IReadOnlyList<string> words)
    {
        var folded = Fold(text);
        return words.All(word => folded.Contains(word, StringComparison.Ordinal));
    }

    private static string Fold(string text)
    {
        var folded = new StringBuilder(text.Length);
        foreach (var letter in text.Normalize(NormalizationForm.FormD).ToLowerInvariant())
        {
            if (CharUnicodeInfo.GetUnicodeCategory(letter) != UnicodeCategory.NonSpacingMark)
            {
                folded.Append(letter == 'đ' ? 'd' : letter);
            }
        }

        return folded.ToString();
    }
}
