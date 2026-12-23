using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Paths;

public sealed record ChildPath(Guid Id, string Title, IReadOnlyList<PathLesson> Lessons);

public sealed record PathLesson(Guid Id, string Slug);

public static class ChildPathReader
{
    // A path without a playable lesson is no path: the child would find an empty screen.
    public static async Task<ChildPath?> ReadAsync(DreamyLearnDbContext db, Guid childId, CancellationToken cancellationToken)
    {
        var path = await (
            from given in db.LearningPathChildren.AsNoTracking()
            join learningPath in db.LearningPaths.AsNoTracking() on given.PathId equals learningPath.Id
            where given.ChildId == childId
            select new { learningPath.Id, learningPath.Title })
            .FirstOrDefaultAsync(cancellationToken);
        if (path is null)
        {
            return null;
        }

        var lessons = await (
            from item in db.LearningPathItems.AsNoTracking()
            join lesson in Playable(db) on item.LessonId equals lesson.Id
            where item.PathId == path.Id
            orderby item.Position
            select new PathLesson(lesson.Id, lesson.Slug))
            .ToListAsync(cancellationToken);

        return lessons.Count == 0 ? null : new ChildPath(path.Id, path.Title, lessons);
    }

    public static async Task<ChildPathDto?> ReadDtoAsync(DreamyLearnDbContext db, Guid childId, CancellationToken cancellationToken) =>
        await ReadAsync(db, childId, cancellationToken) is { } path
            ? new ChildPathDto(path.Id, path.Title, path.Lessons.Select(lesson => lesson.Slug).ToList())
            : null;

    // Published and on a live island: the same lessons the public catalog shows.
    public static IQueryable<Lesson> Playable(DreamyLearnDbContext db) =>
        from lesson in db.Lessons.AsNoTracking()
        join level in db.Levels.AsNoTracking() on lesson.LevelId equals level.Id
        join island in db.Islands.AsNoTracking() on level.IslandId equals island.Id
        where lesson.CurrentPublishedVersion != null && island.Status == IslandStatus.Live
        select lesson;
}
