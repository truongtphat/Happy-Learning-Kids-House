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

    private const long CatalogLock = 1501;

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);

    // Call it inside the transaction of the change, as its last step before the commit.
    public async Task PublishAsync(CancellationToken cancellationToken)
    {
        // Two changes at once: the second waits for the first to commit, so its catalog holds both.
        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock({CatalogLock})", cancellationToken);

        var catalog = await CatalogReader.ReadAsync(db, cancellationToken);
        var bytes = JsonSerializer.SerializeToUtf8Bytes(catalog, _jsonOptions);
        using var stream = new MemoryStream(bytes);
        await storage.SaveAsync(CatalogKey, stream, "application/json", cancellationToken);
    }
}
