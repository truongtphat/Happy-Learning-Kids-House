using System.Globalization;
using System.Text;

namespace DreamyLearn.Api.Features.AiAccess;

// Text that a stranger wrote and the admin reads: no invisible characters that could hide or turn around a part of it.
public static class PlainText
{
    private const int EmojiStyle = 0xFE0F;
    private const int TextStyle = 0xFE0E;
    // Enough for every living script; more pile up over the lines around them.
    private const int MaxMarksInARow = 4;

    // They count as letters, marks or symbols, but show nothing.
    private static readonly HashSet<int> _blank = [0x034F, 0x115F, 0x1160, 0x17B4, 0x17B5, 0x2800, 0x3164, 0xFFA0, 0xFFFC];

    // Null when it is empty, too long or has such characters.
    public static string? Read(string? text, int maxLength, bool allowLines = false)
    {
        var trimmed = text?.Trim();
        return string.IsNullOrEmpty(trimmed) || trimmed.Length > maxLength || HidesSomething(trimmed, allowLines)
            ? null
            : trimmed;
    }

    // Whole characters, not halves: the invisible copy of the alphabet is written with two halves each.
    private static bool HidesSomething(string text, bool allowLines)
    {
        var marksInARow = 0;
        foreach (var rune in text.EnumerateRunes())
        {
            marksInARow = Rune.GetUnicodeCategory(rune) is UnicodeCategory.NonSpacingMark or UnicodeCategory.EnclosingMark ? marksInARow + 1 : 0;
            if (marksInARow > MaxMarksInARow || (!(allowLines && (rune.Value is '\n' or '\r')) && IsHidden(rune)))
            {
                return true;
            }
        }

        return false;
    }

    private static bool IsHidden(Rune rune) =>
        rune == Rune.ReplacementChar
        || _blank.Contains(rune.Value)
        || IsStyleMark(rune.Value)
        || Rune.GetUnicodeCategory(rune) is UnicodeCategory.Control
            or UnicodeCategory.Format
            or UnicodeCategory.LineSeparator
            or UnicodeCategory.ParagraphSeparator
            or UnicodeCategory.PrivateUse
            or UnicodeCategory.OtherNotAssigned;

    // Hundreds of them can follow one letter unseen. Emojis need only the two that are left out.
    private static bool IsStyleMark(int value) =>
        value is (>= 0xFE00 and <= 0xFE0F and not EmojiStyle and not TextStyle) or (>= 0xE0100 and <= 0xE01EF) or (>= 0x180B and <= 0x180F);
}
