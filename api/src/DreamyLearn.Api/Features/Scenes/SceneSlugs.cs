using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Lessons;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Scenes;

public static class SceneSlugs
{
    // As sceneIdSchema in packages/lesson-schema/src/reserved-ids.ts.
    public const int MaxLength = 40;

    private const string Fallback = "scene";

    // Lesson names are avoided too, so one name never means two things in the packs folder.
    public static async Task<string> MakeAsync(DreamyLearnDbContext db, string englishName, CancellationToken cancellationToken)
    {
        var baseSlug = LessonSlugMaker.BaseFrom(englishName, Fallback, MaxLength);
        // With a number at its end the name may be shortened, so everything with the same beginning counts.
        var beginning = baseSlug[..Math.Min(baseSlug.Length, MaxLength - 4)];
        var taken = await db.Scenes.Select(scene => scene.Slug)
            .Concat(db.Lessons.Select(lesson => lesson.Slug))
            .Where(slug => slug.StartsWith(beginning))
            .ToListAsync(cancellationToken);
        return LessonSlugMaker.FirstFree(baseSlug, taken.ToHashSet(StringComparer.Ordinal), MaxLength);
    }
}
