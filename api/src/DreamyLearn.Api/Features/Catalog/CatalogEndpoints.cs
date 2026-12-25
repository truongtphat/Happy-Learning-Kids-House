using DreamyLearn.Api.Data;
using Microsoft.AspNetCore.Http;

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
                var catalog = await CatalogReader.ReadAsync(db, cancellationToken);

                httpContext.Response.Headers.CacheControl = "public, max-age=300";
                return TypedResults.Ok(catalog);
            })
            .WithName("GetCatalog")
            .WithTags("Catalog")
            .Produces<CatalogResponse>(StatusCodes.Status200OK)
            .AllowAnonymous();

        return endpoints;
    }
}
