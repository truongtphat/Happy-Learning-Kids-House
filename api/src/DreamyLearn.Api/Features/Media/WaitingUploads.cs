using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Media;

/// <summary>An upload by an AI tool belongs to its maker until something with it is accepted.</summary>
public static class WaitingUploads
{
    private static readonly TimeSpan _keepUnused = TimeSpan.FromDays(30);

    public static IQueryable<MediaAsset> InLibrary(this IQueryable<MediaAsset> assets) => assets.Where(asset => asset.OwnerId == null);

    public static IQueryable<MediaAsset> UsableBy(this IQueryable<MediaAsset> assets, params IReadOnlyCollection<Guid> owners) =>
        assets.Where(asset => asset.OwnerId == null || owners.Contains(asset.OwnerId.Value));

    public static Task MoveToLibraryAsync(DreamyLearnDbContext db, IReadOnlyCollection<string> keys, CancellationToken cancellationToken) =>
        db.MediaAssets
            .Where(asset => asset.OwnerId != null && keys.Contains(asset.R2Key))
            .ExecuteUpdateAsync(setters => setters.SetProperty(asset => asset.OwnerId, (Guid?)null), cancellationToken);

    // The rows go first: a file without a row does no harm, a row without its file breaks a lesson.
    public static async Task<int> DeleteUnusedAsync(DreamyLearnDbContext db, IMediaStorage storage, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var limit = now - _keepUnused;
        var keys = await db.Database.SqlQuery<string>(
            $"""
            DELETE FROM media_asset AS asset
            WHERE asset.owner_id IS NOT NULL AND asset.uploaded_at < {limit}
              AND NOT EXISTS (SELECT 1 FROM coloring_page WHERE media_id = asset.id)
              AND NOT EXISTS (SELECT 1 FROM lesson_version WHERE strpos(content_json::text, substring(asset.r2key FROM '[^/]+$')) > 0)
              AND NOT EXISTS (SELECT 1 FROM scene WHERE strpos(draft_json::text, substring(asset.r2key FROM '[^/]+$')) > 0)
              AND NOT EXISTS (SELECT 1 FROM content_proposal WHERE status = 'Open' AND strpos(content_json::text, substring(asset.r2key FROM '[^/]+$')) > 0)
            RETURNING asset.r2key AS "Value"
            """).ToListAsync(cancellationToken);
        foreach (var key in keys)
        {
            await storage.DeleteAsync(key, cancellationToken);
        }

        return keys.Count;
    }
}
