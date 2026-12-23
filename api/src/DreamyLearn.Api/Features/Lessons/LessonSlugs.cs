using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

public static class LessonSlugs
{
    // A slug is unique only inside its level. Progress and paths must pick the same lesson for it: the lowest id.
    public static async Task<Dictionary<string, Guid>> LoadLessonIdsBySlugAsync(
        DreamyLearnDbContext db,
        IEnumerable<string> lessonSlugs,
        CancellationToken cancellationToken)
    {
        var slugs = lessonSlugs.Distinct().ToList();
        if (slugs.Count == 0)
        {
            return [];
        }

        // PostgreSQL has no min(uuid), so the lowest id per slug is picked in memory.
        var matches = await db.Lessons
            .AsNoTracking()
            .Where(lesson => slugs.Contains(lesson.Slug))
            .Select(lesson => new { lesson.Slug, lesson.Id })
            .ToListAsync(cancellationToken);

        return matches
            .GroupBy(match => match.Slug)
            .ToDictionary(group => group.Key, group => group.Min(match => match.Id));
    }
}
