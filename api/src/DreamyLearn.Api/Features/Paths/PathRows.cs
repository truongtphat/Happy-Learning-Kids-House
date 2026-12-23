using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Paths;

// Everything stored about paths, for the adult: also lessons that can no longer be played.
public static class PathRows
{
    public static async Task<ILookup<Guid, string>> LessonsAsync(
        DreamyLearnDbContext db,
        IReadOnlyList<Guid> pathIds,
        CancellationToken cancellationToken)
    {
        var rows = await (
            from item in db.LearningPathItems.AsNoTracking()
            join lesson in db.Lessons.AsNoTracking() on item.LessonId equals lesson.Id
            where pathIds.Contains(item.PathId)
            orderby item.Position
            select new { item.PathId, lesson.Slug })
            .ToListAsync(cancellationToken);
        return rows.ToLookup(row => row.PathId, row => row.Slug);
    }

    public static async Task<ILookup<Guid, LearningPathChild>> ChildrenAsync(
        DreamyLearnDbContext db,
        IReadOnlyList<Guid> pathIds,
        CancellationToken cancellationToken)
    {
        var rows = await db.LearningPathChildren
            .AsNoTracking()
            .Where(given => pathIds.Contains(given.PathId))
            .OrderBy(given => given.GivenAt)
            .ToListAsync(cancellationToken);
        return rows.ToLookup(row => row.PathId);
    }
}
