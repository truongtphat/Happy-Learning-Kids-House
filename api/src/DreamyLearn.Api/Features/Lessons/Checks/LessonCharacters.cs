using System.Globalization;
using System.Text;

namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <summary>What may stand in a text. Everything else could hide words from the reviewer or look like something it is not.</summary>
public static class LessonCharacters
{
    private const int Joiner = 0x200D;
    private const int EmojiStyle = 0xFE0F;
    private const int TextStyle = 0xFE0E;
    private const int KeycapFrame = 0x20E3;
    private const int GraphemeJoiner = 0x034F;
    private const int EmptyBraille = 0x2800;
    private const int NoBreakSpace = 0x00A0;
    // A Vietnamese letter written in parts has at most two, as in "ế".
    private const int MaxMarksInARow = 2;

    private const string VietnameseOutsideLatin = "ĂăĐđĨĩŨũƠơƯư";

    /// <returns>The code of the first problem, or null.</returns>
    public static string? FindProblem(string text)
    {
        var runes = text.EnumerateRunes().ToList();
        var marksInARow = 0;
        for (var index = 0; index < runes.Count; index++)
        {
            var rune = runes[index];
            if (rune.Value == Joiner)
            {
                // Only inside an emoji such as a family.
                if (index == 0 || index == runes.Count - 1 || !IsPartOfEmoji(runes[index - 1]) || !IsPartOfEmoji(runes[index + 1]))
                {
                    return LessonProblems.HiddenCharacter;
                }

                continue;
            }

            marksInARow = IsAccent(rune) ? marksInARow + 1 : 0;
            var problem = marksInARow > MaxMarksInARow ? LessonProblems.HiddenCharacter : ProblemOf(rune);
            if (problem is not null)
            {
                return problem;
            }
        }

        return null;
    }

    private static string? ProblemOf(Rune rune) => Rune.GetUnicodeCategory(rune) switch
    {
        UnicodeCategory.UppercaseLetter or UnicodeCategory.LowercaseLetter or UnicodeCategory.TitlecaseLetter
            or UnicodeCategory.ModifierLetter or UnicodeCategory.OtherLetter => IsKnownLetter(rune.Value) ? null : LessonProblems.ForeignLetter,
        UnicodeCategory.DecimalDigitNumber => rune.IsAscii ? null : LessonProblems.ForeignLetter,
        UnicodeCategory.LetterNumber or UnicodeCategory.SpacingCombiningMark => LessonProblems.ForeignLetter,
        UnicodeCategory.NonSpacingMark => IsAccent(rune) || rune.Value is EmojiStyle or TextStyle ? null : LessonProblems.HiddenCharacter,
        UnicodeCategory.EnclosingMark => rune.Value == KeycapFrame ? null : LessonProblems.HiddenCharacter,
        UnicodeCategory.SpaceSeparator => rune.Value is ' ' or NoBreakSpace ? null : LessonProblems.HiddenCharacter,
        UnicodeCategory.Control or UnicodeCategory.Format or UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator
            or UnicodeCategory.PrivateUse or UnicodeCategory.Surrogate or UnicodeCategory.OtherNotAssigned => LessonProblems.HiddenCharacter,
        _ => rune.Value == EmptyBraille || rune == Rune.ReplacementChar ? LessonProblems.HiddenCharacter : null,
    };

    private static bool IsKnownLetter(int value) =>
        value is (>= 'A' and <= 'Z') or (>= 'a' and <= 'z')
            or (>= 0x00C0 and <= 0x00FF)
            or (>= 0x1EA0 and <= 0x1EF9)
        || (value <= char.MaxValue && VietnameseOutsideLatin.Contains((char)value, StringComparison.Ordinal));

    private static bool IsAccent(Rune rune) => rune.Value is >= 0x0300 and <= 0x036F and not GraphemeJoiner;

    private static bool IsPartOfEmoji(Rune rune) =>
        rune.Value == EmojiStyle || Rune.GetUnicodeCategory(rune) is UnicodeCategory.OtherSymbol or UnicodeCategory.ModifierSymbol;
}
