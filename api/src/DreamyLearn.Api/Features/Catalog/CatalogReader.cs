using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Catalog;

public static class CatalogReader
{
    public static async Task<CatalogResponse> ReadAsync(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var islands = await db.Islands
            .AsNoTracking()
            .Include(island => island.Levels)
            .ThenInclude(level => level.Lessons)
            .ToListAsync(cancellationToken);
        // Only the short name and number: drafts are large and never belong in the catalog.
        var scenes = await db.Scenes
            .Where(scene => scene.CurrentPublishedVersion != null)
            .Select(scene => new { scene.Id, scene.Slug, Version = scene.CurrentPublishedVersion!.Value })
            .ToDictionaryAsync(scene => scene.Id, scene => new CatalogSceneResponse(scene.Slug, scene.Version), cancellationToken);

        return CatalogMapper.ToResponse(islands, scenes);
    }
}
