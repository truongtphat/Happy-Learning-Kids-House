namespace DreamyLearn.Api.Features.Paths;

public sealed record PathRequest(string? Title, IReadOnlyList<string>? LessonIds);

public sealed record GivePathRequest(Guid? PathId);

public sealed record PathResponse(
    Guid Id,
    string Title,
    IReadOnlyList<string> LessonIds,
    IReadOnlyList<Guid> ChildIds,
    DateTimeOffset UpdatedAt);

// What the child's devices receive: only lessons that can be played now.
public sealed record ChildPathDto(Guid Id, string Title, IReadOnlyList<string> LessonIds);

public static class PathRequestValidator
{
    public const string InvalidTitle = "invalid_path_title";
    public const string InvalidLessons = "invalid_path_lessons";

    private const int MaxTitleLength = 40;
    private const int MaxLessons = 30;
    private static readonly string[] _notInATitle = ["<", "://", "www."];

    public static IReadOnlyList<string> Validate(PathRequest request)
    {
        var errors = new List<string>();
        if (!IsValidTitle(request.Title?.Trim() ?? string.Empty))
        {
            errors.Add(InvalidTitle);
        }

        if (!AreValidLessons(request.LessonIds ?? []))
        {
            errors.Add(InvalidLessons);
        }

        return errors;
    }

    private static bool IsValidTitle(string title) =>
        title.Length is >= 1 and <= MaxTitleLength
        && !title.Any(char.IsControl)
        && !_notInATitle.Any(part => title.Contains(part, StringComparison.OrdinalIgnoreCase));

    private static bool AreValidLessons(IReadOnlyList<string> lessonIds) =>
        lessonIds.Count is >= 1 and <= MaxLessons
        && !lessonIds.Any(string.IsNullOrEmpty)
        && lessonIds.Distinct().Count() == lessonIds.Count;
}
