using System.Text.Json;
using System.Text.Json.Serialization;

namespace DreamyLearn.Api.Features.Scenes;

public static class SceneJson
{
    // What is left out stays left out: the apps read null as a mistake.
    private static readonly JsonSerializerOptions _options = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    // For content from outside: a missing or null field, or a number written as text, is an error.
    private static readonly JsonSerializerOptions _strict = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        NumberHandling = JsonNumberHandling.Strict,
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
    };

    public static string Write<T>(T value) => JsonSerializer.Serialize(value, _options);

    public static T Read<T>(string json) =>
        JsonSerializer.Deserialize<T>(json, _options) ?? throw new InvalidOperationException("A scene has an empty value.");

    public static T ReadStrict<T>(JsonElement json) =>
        json.Deserialize<T>(_strict) ?? throw new JsonException("A scene has an empty value.");
}
