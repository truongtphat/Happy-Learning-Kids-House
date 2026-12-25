using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace DreamyLearn.Api.Features.Lessons;

// The name of a lesson in addresses, files and children's progress; scenes get theirs the same way. It is made once and never changes.
public static partial class LessonSlugMaker
{
    public const int MaxLength = 60;

    private const string Fallback = "lesson";

    // Same list as packages/lesson-schema/src/reserved-ids.ts: these names belong to the packs/ folder itself.
    private static readonly string[] _reserved = ["scenes", "art-corner", "catalog"];

    public static bool IsReserved(string slug) => _reserved.Contains(slug);

    /// <summary>For a name somebody chose.</summary>
    public static bool IsPossible(string slug) => slug.Length <= MaxLength && !IsReserved(slug) && Pattern().IsMatch(slug);

    public static string BaseFrom(string englishTitle, string fallback = Fallback, int maxLength = MaxLength)
    {
        var slug = new StringBuilder();
        foreach (var letter in englishTitle.Normalize(NormalizationForm.FormD).ToLowerInvariant())
        {
            if (char.IsAsciiLetterLower(letter) || char.IsAsciiDigit(letter))
            {
                slug.Append(letter);
            }
            else if (letter == 'đ')
            {
                slug.Append('d');
            }
            else if (CharUnicodeInfo.GetUnicodeCategory(letter) != UnicodeCategory.NonSpacingMark && slug.Length > 0 && slug[^1] != '-')
            {
                slug.Append('-');
            }
        }

        return slug.Length == 0 ? fallback : Shorten(slug.ToString(), maxLength);
    }

    public static string FirstFree(string baseSlug, IReadOnlySet<string> taken, int maxLength = MaxLength)
    {
        if (!IsReserved(baseSlug) && !taken.Contains(baseSlug))
        {
            return baseSlug;
        }

        for (var number = 2; ; number++)
        {
            var ending = $"-{number}";
            var candidate = Shorten(baseSlug, maxLength - ending.Length) + ending;
            if (!taken.Contains(candidate))
            {
                return candidate;
            }
        }
    }

    [GeneratedRegex(@"\A[a-z0-9]+(-[a-z0-9]+)*\z")]
    private static partial Regex Pattern();

    private static string Shorten(string slug, int length) =>
        (slug.Length > length ? slug[..length] : slug).TrimEnd('-');
}
