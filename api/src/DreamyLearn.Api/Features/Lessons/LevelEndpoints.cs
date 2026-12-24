using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

public static class LevelEndpoints
{
    public static IEndpointRouteBuilder MapLevelEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/staff/levels", ListLevels)
            .WithName("ListStaffLevels")
            .WithTags("Staff Lessons")
            .RequireAuthorization(StaffPolicies.StaffOnly)
            .Produces<IReadOnlyList<StaffLevelResponse>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        return endpoints;
    }

    private static async Task<Ok<List<StaffLevelResponse>>> ListLevels(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var levels = await (
            from level in db.Levels.AsNoTracking()
            join island in db.Islands on level.IslandId equals island.Id
            orderby island.Sort, island.Slug, level.Sort, level.Id
            select new { level.Id, IslandSlug = island.Slug, IslandNameJson = island.NameJson, level.TitleJson, level.ContentLanguage })
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(levels
            .Select(level => new StaffLevelResponse(
                level.Id,
                level.IslandSlug,
                LocalizedTextJson.Parse(level.IslandNameJson, $"level {level.Id}"),
                LocalizedTextJson.Parse(level.TitleJson, $"level {level.Id}"),
                level.ContentLanguage))
            .ToList());
    }
}
