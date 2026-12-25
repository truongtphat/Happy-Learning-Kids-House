using System.Text;
using System.Text.RegularExpressions;

namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <summary>Finds web addresses, email addresses and phone numbers, also when someone tries to hide them.</summary>
public static partial class ContactCheck
{
    private const int MinPhoneDigits = 8;
    private const int CertainPhoneDigits = 9;
    private const int MaxPhoneDigits = 15;
    private const int MaxPhoneGroups = 5;
    private const int LongGroup = 3;

    private static readonly Dictionary<string, char> _digitWords = new(StringComparer.Ordinal)
    {
        ["zero"] = '0',
        ["one"] = '1',
        ["two"] = '2',
        ["three"] = '3',
        ["four"] = '4',
        ["five"] = '5',
        ["six"] = '6',
        ["seven"] = '7',
        ["eight"] = '8',
        ["nine"] = '9',
        ["không"] = '0',
        ["một"] = '1',
        ["hai"] = '2',
        ["ba"] = '3',
        ["bốn"] = '4',
        ["năm"] = '5',
        ["sáu"] = '6',
        ["bảy"] = '7',
        ["tám"] = '8',
        ["chín"] = '9',
    };

    /// <returns>Codes of <see cref="LessonProblems"/>: certain ones are refused, unclear ones are shown to the reviewer.</returns>
    public static (string? Certain, string? Unclear) Find(string text)
    {
        var plain = EmojiParts().Replace(text.Normalize(NormalizationForm.FormKC).ToLowerInvariant(), string.Empty);
        plain = HiddenDot().Replace(plain, ".");
        var joined = SpelledOut().Replace(plain, string.Empty);
        var (certainPhone, unclearPhone) = FindPhone(plain);

        var certain = joined.Contains('@', StringComparison.Ordinal) || certainPhone
            ? LessonProblems.Contact
            : CertainLink().IsMatch(joined) ? LessonProblems.Link : null;
        var unclear = UnclearLink().IsMatch(joined)
            ? LessonProblems.MaybeLink
            : unclearPhone ? LessonProblems.MaybePhone : null;
        return (certain, unclear);
    }

    private static (bool Certain, bool Unclear) FindPhone(string text)
    {
        var digits = Word().Replace(text, word => _digitWords.TryGetValue(word.Value, out var digit) ? digit.ToString() : word.Value);
        var unclear = false;
        foreach (Match run in DigitRun().Matches(digits))
        {
            var groups = Digits().Matches(run.Value).Select(group => group.Value).ToList();
            var count = groups.Sum(group => group.Length);
            if (count < MinPhoneDigits || IsCounting(groups))
            {
                continue;
            }

            var looksDialled = run.Value[0] is '+' or '0' || groups[0].StartsWith("84", StringComparison.Ordinal) || groups.Count == 1;
            // Digits inside a word are more likely a code or a mistake.
            var standsAlone = !IsLetterAt(digits, run.Index - 1) && !IsLetterAt(digits, run.Index + run.Length);
            if (standsAlone
                && count is >= CertainPhoneDigits and <= MaxPhoneDigits
                && looksDialled
                && groups.Count <= MaxPhoneGroups
                && groups.Any(group => group.Length >= LongGroup))
            {
                return (true, false);
            }

            unclear = true;
        }

        return (false, unclear);
    }

    private static bool IsLetterAt(string text, int index) => index >= 0 && index < text.Length && char.IsLetter(text[index]);

    // "1, 2, 3, 4 …" and "10 20 30 …" belong in a lesson.
    private static bool IsCounting(List<string> groups)
    {
        if (groups.Count < 3 || groups.Any(group => group.Length > 4))
        {
            return false;
        }

        var numbers = groups.ConvertAll(int.Parse);
        var step = numbers[1] - numbers[0];
        return numbers.Zip(numbers.Skip(1)).All(pair => pair.Second - pair.First == step);
    }

    // The digit in a keycap emoji is a normal digit with these two behind it.
    [GeneratedRegex(@"[\uFE0E\uFE0F\u20E3]")]
    private static partial Regex EmojiParts();

    // "example(.)com", "example [dot] com" and other signs that look like a dot.
    [GeneratedRegex(@"\s*[(\[{]\s*(?:\.|dot|chấm)\s*[)\]}]\s*|(?<=[\p{L}\d])[\u3002\u00B7\u2022\u2027\u2219\u22C5\u2024](?=\p{L})")]
    private static partial Regex HiddenDot();

    // The space between two single letters: "w w w" is read as "www".
    [GeneratedRegex(@"(?<=(?<![\p{L}\d])\p{L})\s+(?=\p{L}(?![\p{L}\d]))")]
    private static partial Regex SpelledOut();

    [GeneratedRegex(@"https?\s*:|:\s*/\s*/|\bwww\b|[\p{L}\d]\.(com|net|org|vn|edu|gov|info|io|app|me|co|tv|ly|link|site|online|shop|xyz|top|gg|dev)\b|\b(dot|chấm)\s+(com|net|org|vn)\b")]
    private static partial Regex CertainLink();

    [GeneratedRegex(@"[\p{L}\d]\s*\.\s*(com|net|org|vn|edu|gov|info|io)\b|\b(facebook|zalo|youtube|tiktok|instagram|telegram|whatsapp|messenger|discord|roblox)\b|//\s*[\p{L}\d]|(?<![\d.])\d{1,3}(?:\.\d{1,3}){3}(?![\d.])|[\p{L}\d]{2}\.\p{L}{2,}|[\p{L}\d],(?:com|net|org|vn)\b")]
    private static partial Regex UnclearLink();

    [GeneratedRegex(@"\p{L}+")]
    private static partial Regex Word();

    [GeneratedRegex(@"\+?[0-9](?:[\s.,\-()/]*[0-9])*")]
    private static partial Regex DigitRun();

    [GeneratedRegex(@"[0-9]+")]
    private static partial Regex Digits();
}
