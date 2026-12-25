using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Sync;

public sealed record PracticeEvent(
    Guid LessonId,
    ProgressEventType Type,
    bool IsFirstTry,
    bool IsCorrect,
    int? Seconds,
    DateTimeOffset OccurredAt);

public sealed record PracticeSums(Guid LessonId, int Visits, int? Seconds, int Questions, int FirstTryCorrect, DateTimeOffset LastPlayedAt);

public static class LessonPracticeStore
{
    // Give this only events that were not stored before.
    public static async Task AddAsync(
        DreamyLearnDbContext db,
        Guid childId,
        IReadOnlyList<PracticeEvent> newEvents,
        CancellationToken cancellationToken)
    {
        var sums = SumPerLesson(newEvents);
        if (sums.Count == 0)
        {
            return;
        }

        var lessonIds = sums.Select(sum => sum.LessonId).ToArray();
        var visits = sums.Select(sum => sum.Visits).ToArray();
        var seconds = sums.Select(sum => sum.Seconds).ToArray();
        var questions = sums.Select(sum => sum.Questions).ToArray();
        var firstTries = sums.Select(sum => sum.FirstTryCorrect).ToArray();
        var lastPlayed = sums.Select(sum => sum.LastPlayedAt.ToUniversalTime()).ToArray();

        // The database adds, so two devices at the same moment both count.
        await db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO lesson_practice AS known (child_id, lesson_id, visits, seconds, questions, first_try_correct, last_played_at)
            SELECT {childId}, sent.* FROM unnest({lessonIds}, {visits}, {seconds}, {questions}, {firstTries}, {lastPlayed}) AS sent
            ON CONFLICT (child_id, lesson_id) DO UPDATE SET
                visits = known.visits + EXCLUDED.visits,
                seconds = CASE WHEN EXCLUDED.seconds IS NULL THEN known.seconds ELSE COALESCE(known.seconds, 0) + EXCLUDED.seconds END,
                questions = known.questions + EXCLUDED.questions,
                first_try_correct = known.first_try_correct + EXCLUDED.first_try_correct,
                last_played_at = GREATEST(known.last_played_at, EXCLUDED.last_played_at)
            """,
            cancellationToken);
    }

    // Always in the same order: two syncs that lock the same rows never wait for each other in a circle.
    public static IReadOnlyList<PracticeSums> SumPerLesson(IEnumerable<PracticeEvent> events) =>
        events
            .GroupBy(played => played.LessonId)
            .OrderBy(lesson => lesson.Key)
            .Select(lesson => new PracticeSums(
                lesson.Key,
                lesson.Count(played => played.Type == ProgressEventType.Started),
                lesson.Any(played => played.Seconds is not null) ? lesson.Sum(played => played.Seconds ?? 0) : null,
                lesson.Count(IsQuestion),
                lesson.Count(played => IsQuestion(played) && played.IsCorrect),
                lesson.Max(played => played.OccurredAt)))
            .ToList();

    private static bool IsQuestion(PracticeEvent played) => played.Type == ProgressEventType.Answered && played.IsFirstTry;
}
