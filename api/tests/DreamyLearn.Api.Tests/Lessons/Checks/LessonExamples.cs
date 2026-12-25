using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Tests.Languages;

namespace DreamyLearn.Api.Tests.Lessons.Checks;

/// <summary>The examples that packages/lesson-schema is tested with, and the lessons children really play.</summary>
public static class LessonExamples
{
    private const string Companion = """
        {"id":"companion","type":"tap-choice","prompt":{"en":"Tap the cat.","vi":"Chạm vào con mèo."},
         "choices":[{"id":"c1","label":"A","correct":true},{"id":"c2","label":"B"}],
         "feedback":{"correct":{"en":"Great job!","vi":"Giỏi lắm!"},"retry":{"en":"Try again","vi":"Thử lại nhé"}}}
        """;

    public static IReadOnlyList<string> SeedLessonFiles { get; } =
        Directory.GetDirectories(PathOf("content/seed")).Select(folder => Path.Combine(folder, "lesson.json")).Where(File.Exists).ToList();

    public static IReadOnlyList<string> ExampleTypes { get; } =
        Directory.GetFiles(PathOf("packages/lesson-schema/src/testing/lessons"), "*.json").Select(file => Path.GetFileNameWithoutExtension(file)!).ToList();

    public static IEnumerable<(string Type, JsonNode Example)> Of(string kind) => ExampleTypes.SelectMany(type =>
        JsonNode.Parse(File.ReadAllText(PathOf($"packages/lesson-schema/src/testing/lessons/{type}.json")))![kind]!
            .AsArray().Select(example => (type, example!)));

    /// <summary>A lesson that may be reviewed. The companion question makes one of only own words possible.</summary>
    public static JsonObject Lesson(params IEnumerable<JsonNode> activities) => new()
    {
        ["schemaVersion"] = 1,
        ["lessonId"] = "test-lesson",
        ["island"] = "language",
        ["level"] = 1,
        ["objective"] = new JsonObject { ["en"] = "Know the letter A", ["vi"] = "Nhận biết chữ A" },
        ["estimatedMinutes"] = 5,
        ["curriculum"] = new JsonArray(new JsonObject { ["framework"] = "cambridge-yle", ["code"] = "letters" }),
        ["activities"] = new JsonArray([.. activities.Select(activity => activity.DeepClone()), JsonNode.Parse(Companion)]),
        ["rewards"] = new JsonObject { ["stars"] = 3, ["xp"] = 10 },
    };

    private static string PathOf(string relative) => Path.Combine(RepositoryFolder.Root(), relative);

    public static JsonElement Element(JsonNode node) => JsonElement.Parse(node.ToJsonString());
}
