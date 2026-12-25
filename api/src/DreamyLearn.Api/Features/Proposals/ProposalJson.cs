using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using DreamyLearn.Api.Features.Lessons.Checks;

namespace DreamyLearn.Api.Features.Proposals;

public static class ProposalJson
{
    public const int MaxContentBytes = 64 * 1024;

    // Double, unknown and missing fields are mistakes, so the check and the reviewer see the same.
    private static readonly JsonSerializerOptions _strict = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        NumberHandling = JsonNumberHandling.Strict,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        AllowDuplicateProperties = false,
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
        MaxDepth = LessonJson.MaxDepth,
        Converters = { new FiniteNumber() },
    };

    private static readonly JsonSerializerOptions _stored = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public static T? ReadStrict<T>(JsonElement content, ProposalProblems problems)
        where T : class
    {
        try
        {
            if (content.ValueKind != JsonValueKind.Object || Encoding.UTF8.GetByteCount(content.GetRawText()) > MaxContentBytes)
            {
                problems.Add(ProposalProblems.InvalidContent, string.Empty);
                return null;
            }

            return content.Deserialize<T>(_strict);
        }
        catch (Exception exception) when (exception is JsonException or InvalidOperationException)
        {
            problems.Add(ProposalProblems.InvalidField, PathOf(exception));
            return null;
        }
    }

    public static string Write<T>(T content) => JsonSerializer.Serialize(content, _stored);

    public static T Read<T>(string contentJson) =>
        JsonSerializer.Deserialize<T>(contentJson, _stored) ?? throw new InvalidOperationException("A proposal has no content.");

    // 1e999 is valid JSON, but reading makes "endless" of it, which cannot be written again.
    private sealed class FiniteNumber : JsonConverter<double>
    {
        public override double Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options) =>
            reader.TokenType == JsonTokenType.Number && reader.TryGetDouble(out var value) && double.IsFinite(value) ? value : throw new JsonException();

        public override void Write(Utf8JsonWriter writer, double value, JsonSerializerOptions options) => writer.WriteNumberValue(value);
    }

    // "$.friends[0].place" becomes "friends.0.place", as in lessons.
    private static string PathOf(Exception exception) => (exception as JsonException)?.Path is { } path
        ? path.Replace("[", ".", StringComparison.Ordinal).Replace("]", string.Empty, StringComparison.Ordinal).TrimStart('$').TrimStart('.')
        : string.Empty;
}
