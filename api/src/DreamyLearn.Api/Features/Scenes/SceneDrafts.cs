using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Scenes;

public static class SceneDrafts
{
    public static async Task<(Scene? Scene, string? Error)> CreateAsync(
        DreamyLearnDbContext db,
        LocalizedTextResponse name,
        string draftJson,
        CancellationToken cancellationToken)
    {
        if (await db.Scenes.CountAsync(cancellationToken) >= SceneContentRules.MaxScenes)
        {
            return (null, SceneContentRules.TooManyScenes);
        }

        var now = Now();
        var added = new Scene
        {
            Id = Guid.CreateVersion7(),
            Slug = await SceneSlugs.MakeAsync(db, name.En, cancellationToken),
            NameJson = SceneJson.Write(name),
            DraftJson = draftJson,
            DraftUpdatedAt = now,
            CreatedAt = now,
        };
        db.Scenes.Add(added);
        await db.SaveChangesAsync(cancellationToken);
        return (added, null);
    }

    // PostgreSQL keeps millionths of a second; anything finer would never equal the stored time again.
    public static DateTimeOffset Now()
    {
        var now = DateTimeOffset.UtcNow;
        return now.AddTicks(-(now.Ticks % TimeSpan.TicksPerMicrosecond));
    }
}
