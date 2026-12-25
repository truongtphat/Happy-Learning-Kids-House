namespace DreamyLearn.Api.Tests.Security;

/// <summary>Breaks the text of a JSON document at a random place: what a program that builds JSON would never send.</summary>
internal static class RandomText
{
    private const int LongestPart = 40;

    private static readonly string[] _odd =
    [
        "\\ud800", "\\udc00\\ud800", "\\u0000", "\\u200b", "\\u202e", "\\u2028", "\\ufeff", "\\ue000", "\\u00ad", "\u0430", "\u200d", "\ufffd", "\\n", "\\", "\"", "\"\"",
        "<script>", "&#x3c;", "www.example.com", "https://example.com", "w w w . example . com", "0901234567", "a@example.com", "../../secret", "\\u002e\\u002e\\u002f",
        "1e999", "-0", "9999999999999999999", "0.1", "01", "NaN", "null", "true", ",", ":", "{", "}", "[", "]", "[[[[[[[[[[[[[[[[[[[[", "/**/", "\t", "\r\n",
        "\"id\":\"x\",", "\"__proto__\":{},", "\"state\":\"published\",",
    ];

    public static string Apply(string text, Random random)
    {
        var start = random.Next(text.Length);
        var part = text.Substring(start, random.Next(Math.Min(LongestPart, text.Length - start)));
        return random.Next(3) switch
        {
            0 => text.Remove(start, part.Length),
            1 => text.Insert(start, part),
            _ => text.Insert(start, _odd[random.Next(_odd.Length)]),
        };
    }
}
