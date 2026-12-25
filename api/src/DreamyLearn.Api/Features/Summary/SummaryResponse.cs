namespace DreamyLearn.Api.Features.Summary;

public sealed record SummaryResponse(
    SummaryTotals Totals,
    IReadOnlyList<PlayDayDto> PlayDays,
    IReadOnlyList<SkillDto> Skills,
    IReadOnlyList<RecentLessonDto> Recent,
    PathProgressDto? Path);

public sealed record PathProgressDto(string Title, int LessonsCompleted, int LessonsTotal);

public sealed record SummaryTotals(int LessonsCompleted, int Stars, int Attempts);

public sealed record PlayDayDto(string Date, int Seconds, int ArtSeconds, int Drawings);

public sealed record SkillDto(string Framework, string Code, int LessonsCompleted, int LessonsTotal);

public sealed record RecentLessonDto(string LessonId, int Stars, DateTimeOffset CompletedAt);
