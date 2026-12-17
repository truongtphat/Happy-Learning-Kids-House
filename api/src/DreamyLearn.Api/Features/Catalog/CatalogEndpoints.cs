using DreamyLearn.Api.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Catalog;

public static class CatalogEndpoints
{
    public static IEndpointRouteBuilder MapCatalogEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/catalog", async (
                DreamyLearnDbContext db,
                HttpContext httpContext,
                CancellationToken cancellationToken) =>
            {
                var islands = await db.Islands
                    .AsNoTracking()
                    .Include(island => island.Levels)
                    .ThenInclude(level => level.Lessons)
                    .ToListAsync(cancellationToken);

                httpContext.Response.Headers.CacheControl = "public, max-age=300";
                return TypedResults.Ok(CatalogMapper.ToResponse(islands));
            })
            .WithName("GetCatalog")
            .WithTags("Catalog")
            .Produces<CatalogResponse>(StatusCodes.Status200OK)
            .AllowAnonymous();

        return endpoints;
    }
}
