using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Features.Lessons;

public sealed record LessonPlace(string LessonId, string Island, int Level, string? ContentLanguage);

// Where a lesson belongs is decided by its level. The copy inside the content exists for the player and must say the same.
public static class LessonPlacement
{
    private const string LessonIdKey = "lessonId";
    private const string IslandKey = "island";
    private const string LevelKey = "level";
    private const string ContentLanguageKey = "contentLanguage";
    private const int UsualMinutes = 5;
    private const int UsualStars = 3;
    private const int UsualXp = 10;

    // A field that is still missing is an unfinished draft, not a contradiction; only a missing language already says something.
    public static bool Fits(JsonElement content, LessonPlace place) =>
        SaysNothingElse(content, LessonIdKey, value => value.ValueKind == JsonValueKind.String && value.ValueEquals(place.LessonId))
        && SaysNothingElse(content, IslandKey, value => value.ValueKind == JsonValueKind.String && value.ValueEquals(place.Island))
        && SaysNothingElse(content, LevelKey, value => value.ValueKind == JsonValueKind.Number && value.TryGetInt32(out var level) && level == place.Level)
        && ReadLanguage(content) == place.ContentLanguage;

    // Everything the player needs except what only the author can write.
    public static string FirstContent(LessonPlace place)
    {
        var content = new JsonObject
        {
            ["schemaVersion"] = 1,
            [LessonIdKey] = place.LessonId,
            [IslandKey] = place.Island,
            [LevelKey] = place.Level,
        };
        if (place.ContentLanguage is not null)
        {
            content[ContentLanguageKey] = place.ContentLanguage;
        }

        content["objective"] = new JsonObject(SupportedLanguages.All.Select(language => KeyValuePair.Create<string, JsonNode?>(language, string.Empty)));
        content["estimatedMinutes"] = UsualMinutes;
        content["curriculum"] = new JsonArray();
        content["activities"] = new JsonArray();
        content["rewards"] = new JsonObject { ["stars"] = UsualStars, ["xp"] = UsualXp };
        return content.ToJsonString();
    }

    /// <summary>Adds the place where the content does not name one.</summary>
    public static JsonElement WithPlace(JsonElement content, LessonPlace place)
    {
        var filled = JsonObject.Create(content)!;
        filled.TryAdd("schemaVersion", 1);
        filled.TryAdd(LessonIdKey, place.LessonId);
        filled.TryAdd(IslandKey, place.Island);
        filled.TryAdd(LevelKey, place.Level);
        if (place.ContentLanguage is not null)
        {
            filled.TryAdd(ContentLanguageKey, place.ContentLanguage);
        }

        return JsonSerializer.SerializeToElement(filled);
    }

    private static bool SaysNothingElse(JsonElement content, string key, Func<JsonElement, bool> matches) =>
        !content.TryGetProperty(key, out var value) || matches(value);

    private static string? ReadLanguage(JsonElement content) =>
        content.TryGetProperty(ContentLanguageKey, out var value) && value.ValueKind != JsonValueKind.Null ? value.ToString() : null;
}
