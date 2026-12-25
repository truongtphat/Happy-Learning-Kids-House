using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Languages;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Scenes;

public static class SceneUses
{
    public const string Island = "island";
    public const string Lesson = "lesson";

    /// <param name="db">The database.</param>
    /// <param name="sceneId">One scene, or null for all.</param>
    /// <param name="cancellationToken">Stops the reading.</param>
    public static async Task<ILookup<Guid, SceneUse>> ReadAsync(DreamyLearnDbContext db, Guid? sceneId, CancellationToken cancellationToken)
    {
        var islands = db.Islands.Where(island => island.SceneId != null);
        var lessons = db.Lessons.Where(lesson => lesson.SceneId != null);
        if (sceneId is { } id)
        {
            islands = islands.Where(island => island.SceneId == id);
            lessons = lessons.Where(lesson => lesson.SceneId == id);
        }

        var usingIslands = await islands
            .OrderBy(island => island.Sort)
            .Select(island => new { SceneId = island.SceneId!.Value, island.Id, island.NameJson })
            .ToListAsync(cancellationToken);
        var usingLessons = await lessons
            .OrderBy(lesson => lesson.Slug)
            .Select(lesson => new { SceneId = lesson.SceneId!.Value, lesson.Id, lesson.TitleJson })
            .ToListAsync(cancellationToken);

        return usingIslands
            .Select(island => (island.SceneId, Use: new SceneUse(Island, island.Id, LocalizedTextJson.Parse(island.NameJson, $"island {island.Id}"))))
            .Concat(usingLessons.Select(lesson =>
                (lesson.SceneId, Use: new SceneUse(Lesson, lesson.Id, LocalizedTextJson.Parse(lesson.TitleJson, $"lesson {lesson.Id}")))))
            .ToLookup(pair => pair.SceneId, pair => pair.Use);
    }

    public static async Task<bool> AnyAsync(DreamyLearnDbContext db, Guid sceneId, CancellationToken cancellationToken) =>
        await db.Islands.AnyAsync(island => island.SceneId == sceneId, cancellationToken)
        || await db.Lessons.AnyAsync(lesson => lesson.SceneId == sceneId, cancellationToken);
}
