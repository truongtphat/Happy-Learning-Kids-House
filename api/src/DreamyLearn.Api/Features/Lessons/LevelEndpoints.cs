using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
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
        endpoints.MapPost("/staff/levels", CreateLevel)
            .WithName("CreateStaffLevel")
            .WithTags("Staff Lessons")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .Produces<StaffLevelResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
        endpoints.MapPut("/staff/islands/{id:guid}/levels/order", OrderLevels)
            .WithName("OrderStaffLevels")
            .WithTags("Staff Lessons")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        return endpoints;
    }

    private static async Task<Ok<List<StaffLevelResponse>>> ListLevels(DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        TypedResults.Ok(await ReadAsync(db, db.Levels, cancellationToken));

    private static async Task<IResult> CreateLevel(
        CreateLevelRequest request,
        LevelService levels,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = LessonRequestValidator.ValidateNewLevel(request);
        if (errors.Count > 0)
        {
            return Problem(StatusCodes.Status400BadRequest, "Invalid request.", errors);
        }

        var title = new LocalizedTextResponse(request.Title!.En!.Trim(), request.Title.Vi!.Trim());
        var (created, problem) = await levels.CreateAsync(request.IslandId, title, request.ContentLanguage, cancellationToken);
        return created is null
            ? NotPossible(problem)
            : TypedResults.Created(
                "/staff/levels",
                (await ReadAsync(db, db.Levels.Where(level => level.Id == created.Id), cancellationToken)).Single());
    }

    private static async Task<IResult> OrderLevels(
        Guid id,
        LevelOrderRequest request,
        LevelService levels,
        CancellationToken cancellationToken)
    {
        var problem = await levels.ReorderAsync(id, request.LevelIds ?? [], cancellationToken);
        return problem is null ? TypedResults.NoContent() : NotPossible(problem);
    }

    private static ProblemHttpResult NotPossible(LevelProblem? problem) => problem switch
    {
        LevelProblem.IslandNotFound => Problem(StatusCodes.Status404NotFound, "Island not found.", [LevelProblemCodes.Of(LevelProblem.IslandNotFound)]),
        LevelProblem.TooManyLevels => Problem(StatusCodes.Status409Conflict, "The island is full.", [LevelProblemCodes.Of(LevelProblem.TooManyLevels)]),
        LevelProblem.OrderMismatch => Problem(StatusCodes.Status409Conflict, "The list is not the levels of this island.", [LevelProblemCodes.Of(LevelProblem.OrderMismatch)]),
        LevelProblem.LevelHasLessons => Problem(StatusCodes.Status409Conflict, "A level with lessons keeps its place.", [LevelProblemCodes.Of(LevelProblem.LevelHasLessons)]),
        _ => throw new ArgumentOutOfRangeException(nameof(problem), problem, null),
    };

    private static ProblemHttpResult Problem(int statusCode, string title, IReadOnlyList<string> errors) =>
        TypedResults.Problem(title: title, statusCode: statusCode, extensions: new Dictionary<string, object?> { ["errors"] = errors });

    private static async Task<List<StaffLevelResponse>> ReadAsync(
        DreamyLearnDbContext db,
        IQueryable<Level> source,
        CancellationToken cancellationToken)
    {
        var levels = await (
            from level in source.AsNoTracking()
            join island in db.Islands on level.IslandId equals island.Id
            orderby island.Sort, island.Slug, level.Sort, level.Id
            select new { level.Id, level.IslandId, IslandSlug = island.Slug, IslandNameJson = island.NameJson, level.TitleJson, level.ContentLanguage })
            .ToListAsync(cancellationToken);

        return levels
            .Select(level => new StaffLevelResponse(
                level.Id,
                level.IslandSlug,
                LocalizedTextJson.Parse(level.IslandNameJson, $"level {level.Id}"),
                LocalizedTextJson.Parse(level.TitleJson, $"level {level.Id}"),
                level.ContentLanguage,
                level.IslandId))
            .ToList();
    }
}
