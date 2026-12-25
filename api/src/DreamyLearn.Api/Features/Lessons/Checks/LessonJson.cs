using System.Security.Cryptography;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <summary>Strict reading and one written form, so that the check, the database and the reviewer all see the same content.</summary>
public static partial class LessonJson
{
    public const int MaxDepth = 16;

    private static readonly JsonDocumentOptions _strict = new() { MaxDepth = MaxDepth, AllowDuplicateProperties = false };
    private static readonly JsonWriterOptions _readable = new() { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

    // Null, with a problem, when two programs could understand the content differently.
    public static JsonElement? ReadStrict(JsonElement content, ProblemList problems)
    {
        JsonElement read;
        try
        {
            using var document = JsonDocument.Parse(content.GetRawText(), _strict);
            read = document.RootElement.Clone();
        }
        catch (Exception exception) when (exception is JsonException or InvalidOperationException)
        {
            problems.Add(LessonProblems.UnreadableJson, string.Empty);
            return null;
        }

        var before = problems.Found.Count;
        CheckValues(read, string.Empty, problems);
        return problems.Found.Count == before ? read : null;
    }

    public static string Write(JsonElement content)
    {
        using var stream = new MemoryStream();
        using (var writer = new Utf8JsonWriter(stream, _readable))
        {
            WriteSorted(content, writer);
        }

        return System.Text.Encoding.UTF8.GetString(stream.ToArray());
    }

    /// <summary>The same for the same content, however its fields are ordered or spaced.</summary>
    public static string Hash(string contentJson)
    {
        using var document = JsonDocument.Parse(contentJson);
        return Convert.ToHexStringLower(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(Write(document.RootElement))));
    }

    private static void CheckValues(JsonElement value, string path, ProblemList problems)
    {
        switch (value.ValueKind)
        {
            case JsonValueKind.Object:
                foreach (var property in value.EnumerateObject())
                {
                    if (ReadName(property) is not { } name || LessonCharacters.FindProblem(name) is not null)
                    {
                        problems.Add(LessonProblems.HiddenCharacter, path);
                        continue;
                    }

                    CheckValues(property.Value, ContentPath.Join(path, name), problems);
                }

                break;
            case JsonValueKind.Array:
                var index = 0;
                foreach (var entry in value.EnumerateArray())
                {
                    CheckValues(entry, ContentPath.Join(path, index++), problems);
                }

                break;
            case JsonValueKind.Number when !PlainNumber().IsMatch(value.GetRawText()):
                problems.Add(LessonProblems.OddNumber, path);
                break;
            case JsonValueKind.String:
                var text = ReadText(value);
                if (text is null)
                {
                    problems.Add(LessonProblems.HiddenCharacter, path);
                }
                else if (LessonCharacters.FindProblem(text) is { } code)
                {
                    problems.Add(code, path);
                }

                break;
        }
    }

    // Half of a character pair is valid JSON but no text.
    private static string? ReadText(JsonElement value)
    {
        try
        {
            return value.GetString();
        }
        catch (InvalidOperationException)
        {
            return null;
        }
    }

    private static string? ReadName(JsonProperty property)
    {
        try
        {
            return property.Name;
        }
        catch (InvalidOperationException)
        {
            return null;
        }
    }

    private static void WriteSorted(JsonElement value, Utf8JsonWriter writer)
    {
        switch (value.ValueKind)
        {
            case JsonValueKind.Object:
                writer.WriteStartObject();
                foreach (var property in value.EnumerateObject().OrderBy(property => property.Name, StringComparer.Ordinal))
                {
                    writer.WritePropertyName(property.Name);
                    WriteSorted(property.Value, writer);
                }

                writer.WriteEndObject();
                break;
            case JsonValueKind.Array:
                writer.WriteStartArray();
                foreach (var entry in value.EnumerateArray())
                {
                    WriteSorted(entry, writer);
                }

                writer.WriteEndArray();
                break;
            default:
                value.WriteTo(writer);
                break;
        }
    }

    [GeneratedRegex(@"\A(0|-?[1-9][0-9]{0,8})\z")]
    private static partial Regex PlainNumber();
}
