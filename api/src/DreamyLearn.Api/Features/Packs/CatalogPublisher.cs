using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Media;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Packs;

// Rebuilds the catalog from the database so it always matches each lesson's current published version.
public sealed class CatalogPublisher(DreamyLearnDbContext db, IMediaStorage storage)
{
    public const string CatalogKey = "packs/catalog.json";

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);

    public async Task PublishAsync(CancellationToken cancellationToken)
    {
        var islands = await db.Islands
            .AsNoTracking()
            .Include(island => island.Levels)
            .ThenInclude(level => level.Lessons)
            .OrderBy(island => island.Sort)
            .ToListAsync(cancellationToken);

        var catalog = CatalogMapper.ToResponse(islands);
        var bytes = JsonSerializer.SerializeToUtf8Bytes(catalog, _jsonOptions);
        using var stream = new MemoryStream(bytes);
        await storage.SaveAsync(CatalogKey, stream, "application/json", cancellationToken);
    }
}
