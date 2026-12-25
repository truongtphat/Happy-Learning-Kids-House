using System.Globalization;

namespace DreamyLearn.Api.Features.AiAccess;

// Text that a stranger wrote and the admin reads: no invisible characters that could hide or turn around a part of it.
public static class PlainText
{
    // Null when it is empty, too long or has such characters.
    public static string? Read(string? text, int maxLength, bool allowLines = false)
    {
        var trimmed = text?.Trim();
        return string.IsNullOrEmpty(trimmed) || trimmed.Length > maxLength || trimmed.Any(character => IsHidden(character, allowLines))
            ? null
            : trimmed;
    }

    private static bool IsHidden(char character, bool allowLines) =>
        !(allowLines && (character is '\n' or '\r'))
        && char.GetUnicodeCategory(character) is UnicodeCategory.Control
            or UnicodeCategory.Format
            or UnicodeCategory.LineSeparator
            or UnicodeCategory.ParagraphSeparator
            or UnicodeCategory.PrivateUse;
}
