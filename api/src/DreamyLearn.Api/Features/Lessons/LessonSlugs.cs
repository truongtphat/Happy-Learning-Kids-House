using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

public static class LessonSlugs
{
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

        return await db.Lessons
            .AsNoTracking()
            .Where(lesson => slugs.Contains(lesson.Slug))
            .ToDictionaryAsync(lesson => lesson.Slug, lesson => lesson.Id, cancellationToken);
    }
}
