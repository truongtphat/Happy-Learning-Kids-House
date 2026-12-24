using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Summary;

public sealed record PublishedGoal(Guid LessonId, string Framework, string Code);

// The goals of all published lessons, the same for every family, so they are read once and kept.
public sealed class LearningGoals(TimeProvider clock)
{
    // The import runs as its own program and cannot drop them here.
    private static readonly TimeSpan _keepFor = TimeSpan.FromMinutes(5);

    private volatile Kept? _kept;
    private int _changes;

    public async Task<IReadOnlyList<PublishedGoal>> GetAsync(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        if (_kept is { } kept && clock.GetUtcNow() < kept.Until)
        {
            return kept.Goals;
        }

        var changesBefore = Volatile.Read(ref _changes);
        var goals = await (
            from link in db.LessonCurriculums.AsNoTracking()
            join lesson in db.Lessons.AsNoTracking() on link.LessonId equals lesson.Id
            join tag in db.CurriculumTags.AsNoTracking() on link.CurriculumTagId equals tag.Id
            where lesson.CurrentPublishedVersion != null
            select new PublishedGoal(link.LessonId, tag.Framework, tag.Code))
            .ToListAsync(cancellationToken);

        // Something published while reading: this answer may be old, so it is used once and not kept.
        if (changesBefore == Volatile.Read(ref _changes))
        {
            _kept = new Kept(goals, clock.GetUtcNow() + _keepFor);
        }

        return goals;
    }

    public void Drop()
    {
        Interlocked.Increment(ref _changes);
        _kept = null;
    }

    private sealed record Kept(IReadOnlyList<PublishedGoal> Goals, DateTimeOffset Until);
}
