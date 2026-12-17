using System.Text;
using System.Text.Json;

namespace DreamyLearn.Api.Features.Drafting;

public sealed class DraftResponseException : Exception
{
    public DraftResponseException(string errorCode)
        : base(errorCode)
    {
        ErrorCode = errorCode;
    }

    public string ErrorCode { get; }
}

public static class DraftResponseParser
{
    public const string BadDraft = "bad_draft";
    public const string UnsafeContent = "unsafe_content";

    private const int MaxDraftBytes = 256 * 1024;
    private const string Fence = "```";
    private static readonly string[] _unsafeMarkers = ["http://", "https://", "<"];

    public static JsonElement Parse(string text)
    {
        if (Encoding.UTF8.GetByteCount(text) > MaxDraftBytes)
        {
            throw new DraftResponseException(BadDraft);
        }

        JsonElement root;
        try
        {
            using var document = JsonDocument.Parse(StripFence(text.Trim()));
            root = document.RootElement.Clone();
        }
        catch (JsonException)
        {
            throw new DraftResponseException(BadDraft);
        }

        if (root.ValueKind != JsonValueKind.Object)
        {
            throw new DraftResponseException(BadDraft);
        }

        return ContainsUnsafeString(root) ? throw new DraftResponseException(UnsafeContent) : root;
    }

    private static string StripFence(string text)
    {
        if (!text.StartsWith(Fence, StringComparison.Ordinal))
        {
            return text;
        }

        var firstLineEnd = text.IndexOf('\n');
        var body = firstLineEnd < 0 ? string.Empty : text[(firstLineEnd + 1)..].Trim();

        return body.EndsWith(Fence, StringComparison.Ordinal) ? body[..^Fence.Length].TrimEnd() : body;
    }

    private static bool ContainsUnsafeString(JsonElement element) => element.ValueKind switch
    {
        JsonValueKind.String => ContainsUnsafeMarker(element.GetString()),
        JsonValueKind.Object => element.EnumerateObject().Any(property => ContainsUnsafeString(property.Value)),
        JsonValueKind.Array => element.EnumerateArray().Any(ContainsUnsafeString),
        _ => false,
    };

    private static bool ContainsUnsafeMarker(string? value) =>
        value is not null && _unsafeMarkers.Any(marker => value.Contains(marker, StringComparison.OrdinalIgnoreCase));
}
