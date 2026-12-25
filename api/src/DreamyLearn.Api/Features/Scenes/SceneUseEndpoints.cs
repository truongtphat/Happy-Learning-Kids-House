using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Packs;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Scenes;

// Which island or lesson shows which scene. A choice reaches children with the next catalog, without publishing a lesson.
public static class SceneUseEndpoints
{
    public const string SceneNotPublished = "scene_not_published";

    private const string NotFoundCode = "not_found";

    public static IEndpointRouteBuilder MapSceneUseEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff")
            .WithTags("Staff Scenes")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        group.MapGet("/islands", ListIslands).WithName("ListStaffIslands").Produces<IReadOnlyList<StaffIslandResponse>>();

        var choice = group.MapGroup("")
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound);
        choice.MapPut("/islands/{id:guid}/scene", ChooseForIsland).WithName("ChooseIslandScene").Produces<SceneChoiceResponse>();
        choice.MapPut("/lessons/{id:guid}/scene", ChooseForLesson).WithName("ChooseLessonScene").Produces<SceneChoiceResponse>();

        return endpoints;
    }

    private static async Task<Ok<List<StaffIslandResponse>>> ListIslands(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var islands = await db.Islands.AsNoTracking()
            .OrderBy(island => island.Sort)
            .ThenBy(island => island.Slug)
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(islands
            .Select(island => new StaffIslandResponse(
                island.Id,
                island.Slug,
                LocalizedTextJson.Parse(island.NameJson, $"island {island.Id}"),
                island.Status == IslandStatus.Live ? "live" : "coming_soon",
                island.SceneId))
            .ToList());
    }

    private static Task<IResult> ChooseForIsland(
        Guid id,
        SceneChoiceRequest request,
        DreamyLearnDbContext db,
        CatalogPublisher catalog,
        CancellationToken cancellationToken) =>
        ChooseAsync(
            request.SceneId,
            () => db.Islands
                .Where(island => island.Id == id)
                .ExecuteUpdateAsync(change => change.SetProperty(island => island.SceneId, request.SceneId), cancellationToken),
            db,
            catalog,
            cancellationToken);

    private static Task<IResult> ChooseForLesson(
        Guid id,
        SceneChoiceRequest request,
        DreamyLearnDbContext db,
        CatalogPublisher catalog,
        CancellationToken cancellationToken) =>
        ChooseAsync(
            request.SceneId,
            () => db.Lessons
                .Where(lesson => lesson.Id == id)
                .ExecuteUpdateAsync(change => change.SetProperty(lesson => lesson.SceneId, request.SceneId), cancellationToken),
            db,
            catalog,
            cancellationToken);

    // One transaction with the catalog: when it cannot be written, the old choice stays.
    private static async Task<IResult> ChooseAsync(
        Guid? sceneId,
        Func<Task<int>> saveChoiceAsync,
        DreamyLearnDbContext db,
        CatalogPublisher catalog,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        if (sceneId is { } id && !await CanBeChosenAsync(db, id, cancellationToken))
        {
            return ApiProblem.BadRequest(SceneNotPublished);
        }

        if (await saveChoiceAsync() == 0)
        {
            return ApiProblem.Create(StatusCodes.Status404NotFound, "Island or lesson not found.", NotFoundCode);
        }

        await catalog.PublishAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return TypedResults.Ok(new SceneChoiceResponse(sceneId));
    }

    // FOR SHARE keeps the scene from being archived until the choice is saved.
    private static async Task<bool> CanBeChosenAsync(DreamyLearnDbContext db, Guid sceneId, CancellationToken cancellationToken)
    {
        var found = await db.Database
            .SqlQuery<bool>($"SELECT NOT archived AND current_published_version IS NOT NULL FROM scene WHERE id = {sceneId} FOR SHARE")
            .ToListAsync(cancellationToken);
        return found is [true];
    }
}
