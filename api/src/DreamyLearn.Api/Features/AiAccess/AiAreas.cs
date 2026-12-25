namespace DreamyLearn.Api.Features.AiAccess;

// What a person may work on with an AI tool; docs/01-product/ai-access-spec.md explains each one.
public static class AiAreas
{
    public const string Lessons = "lessons";
    public const string Curriculum = "curriculum";
    public const string Levels = "levels";
    public const string Coloring = "coloring";
    public const string Scenes = "scenes";
    public const string Pictures = "pictures";
    public const string Sound = "sound";
    public const string Ideas = "ideas";

    public static IReadOnlyList<string> All { get; } =
        [Lessons, Curriculum, Levels, Coloring, Scenes, Pictures, Sound, Ideas];

    // In our own order and each once. Null when one is unknown or none is chosen.
    public static string[]? Read(IReadOnlyList<string>? chosen) =>
        chosen is { Count: > 0 } && chosen.All(All.Contains) ? [.. All.Where(chosen.Contains)] : null;
}
