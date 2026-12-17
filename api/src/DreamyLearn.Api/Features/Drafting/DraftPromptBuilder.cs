namespace DreamyLearn.Api.Features.Drafting;

// Only request fields go into the prompt: never staff names, emails or child data.
public static class DraftPromptBuilder
{
    private const string Instructions = """
        You write one lesson for a children's learning app for ages 6 to 8.
        Output one JSON object only: no prose and no code fence.
        Use schemaVersion 1 with these fields: schemaVersion, lessonId, island, level, objective {en, vi},
        estimatedMinutes (1 to 15), curriculum (array), activities (1 to 5 items, each with id, type and the
        fields that type needs), rewards {stars 1 to 3, xp}.
        Write every text in English and in Vietnamese as {en, vi}.
        Use calm, kind wording. No shaming, no timers, no streaks.
        Original content only: no brand names, no URLs, no image files. Use a symbol emoji for pictures.
        """;

    public static string Build(DraftRequest request)
    {
        var lines = new List<string>
        {
            Instructions,
            string.Empty,
            $"Island: {request.Island}",
            $"Level: {request.Level}",
            $"Topic: {request.Topic}",
            $"Activity types, in this order: {string.Join(", ", request.ActivityTypes)}",
        };
        lines.AddRange(ObjectiveLines(request.Objective));

        return string.Join('\n', lines);
    }

    private static IEnumerable<string> ObjectiveLines(DraftObjective? objective) => objective is null
        ? ["Objective: write one from the topic."]
        : [$"Objective (en): {objective.En}", $"Objective (vi): {objective.Vi}"];
}
