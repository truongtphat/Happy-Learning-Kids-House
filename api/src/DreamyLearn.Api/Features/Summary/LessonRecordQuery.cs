using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Summary;

// Seconds is null when no event of the lesson carried a time.
public sealed record LessonRecordDto(
    string LessonId,
    int Visits,
    int? Seconds,
    int Questions,
    int FirstTryCorrect,
    int BestStars,
    DateTimeOffset? CompletedAt,
    DateTimeOffset LastPlayedAt);

public sealed record ChildLessonRecord(Guid ChildId, LessonRecordDto Lesson);

public static class LessonRecordQuery
{
    // Last played first. The parent's page and the family's download show the same.
    public static IQueryable<ChildLessonRecord> ForChildren(DreamyLearnDbContext db, IReadOnlyCollection<Guid> childIds) =>
        from practice in db.LessonPractices.AsNoTracking()
        where childIds.Contains(practice.ChildId)
        join lesson in db.Lessons on practice.LessonId equals lesson.Id
        join finished in db.LessonProgresses
            on new { practice.ChildId, practice.LessonId } equals new { finished.ChildId, finished.LessonId } into progress
        from best in progress.DefaultIfEmpty()
        orderby practice.LastPlayedAt descending
        select new ChildLessonRecord(
            practice.ChildId,
            new LessonRecordDto(
                lesson.Slug,
                practice.Visits,
                practice.Seconds,
                practice.Questions,
                practice.FirstTryCorrect,
                best == null ? 0 : best.BestStars,
                best == null ? null : best.CompletedAt,
                practice.LastPlayedAt));
}
