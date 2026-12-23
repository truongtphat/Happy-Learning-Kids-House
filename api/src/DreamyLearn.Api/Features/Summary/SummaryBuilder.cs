using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Paths;
using DreamyLearn.Api.Features.Sync;

namespace DreamyLearn.Api.Features.Summary;

public static class SummaryBuilder
{
    public const int PlayDayWindowDays = 28;

    public static SummaryTotals Totals(IEnumerable<LessonProgress> progressRows)
    {
        var rows = progressRows.ToList();
        return new SummaryTotals(
            rows.Count(row => row.CompletedAt is not null),
            rows.Sum(row => row.BestStars),
            rows.Sum(row => row.Attempts));
    }

    public static IReadOnlyList<PlayDayDto> PlayDays(IEnumerable<(DateOnly Day, int Seconds)> rows, DateOnly today)
    {
        var secondsByDay = rows
            .GroupBy(row => row.Day)
            .ToDictionary(group => group.Key, group => PlayDayRules.DayTotal(group.Select(row => row.Seconds)));
        var firstDay = today.AddDays(-(PlayDayWindowDays - 1));

        return Enumerable.Range(0, PlayDayWindowDays)
            .Select(offset => firstDay.AddDays(offset))
            .Select(day => new PlayDayDto(
                PlayDayRules.Format(day),
                secondsByDay.GetValueOrDefault(day)))
            .ToList();
    }

    public static PathProgressDto? Path(ChildPath? path, IReadOnlySet<Guid> completedLessonIds) =>
        path is null
            ? null
            : new PathProgressDto(path.Title, path.Lessons.Count(lesson => completedLessonIds.Contains(lesson.Id)), path.Lessons.Count);

    public static IReadOnlyList<SkillDto> Skills(
        IEnumerable<(Guid LessonId, string Framework, string Code)> publishedLessonTags,
        IReadOnlySet<Guid> completedLessonIds)
    {
        return publishedLessonTags
            .GroupBy(link => (link.Framework, link.Code))
            .Select(group => new SkillDto(
                group.Key.Framework,
                group.Key.Code,
                group.Count(link => completedLessonIds.Contains(link.LessonId)),
                group.Count()))
            .OrderBy(skill => skill.Framework, StringComparer.Ordinal)
            .ThenBy(skill => skill.Code, StringComparer.Ordinal)
            .ToList();
    }
}
