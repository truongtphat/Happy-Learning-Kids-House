using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Scenes;

public static class SceneEndpoints
{
    public const string SceneChanged = "scene_changed";
    public const string SceneInUse = "scene_in_use";

    private const string NotFoundCode = "not_found";

    public static IEndpointRouteBuilder MapSceneEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/scenes")
            .WithTags("Staff Scenes")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .AddEndpointFilter(RefuseLostRaceAsync)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);

        group.MapGet("", ListScenes).WithName("ListScenes").Produces<IReadOnlyList<SceneListItem>>();
        group.MapPost("", CreateScene).WithName("CreateScene")
            .Produces<SceneResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        var one = group.MapGroup("/{id:guid}").ProducesProblem(StatusCodes.Status404NotFound);
        one.MapGet("", GetScene).WithName("GetScene").Produces<SceneResponse>();

        var change = one.MapGroup("").ProducesProblem(StatusCodes.Status409Conflict);
        change.MapPut("/draft", SaveDraft).WithName("SaveSceneDraft")
            .Produces<SceneResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest);
        change.MapPost("/publish", Publish).WithName("PublishScene")
            .Produces<SceneResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest);
        change.MapPost("/versions/{version:int}/restore", Restore).WithName("RestoreSceneVersion").Produces<SceneResponse>();
        change.MapPost("/archive", Archive).WithName("ArchiveScene").Produces<SceneResponse>();
        change.MapPost("/unarchive", Unarchive).WithName("UnarchiveScene").Produces<SceneResponse>();

        return endpoints;
    }

    // Two windows saving at the same moment: the second one is told, instead of overwriting the first.
    private static async ValueTask<object?> RefuseLostRaceAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        try
        {
            return await next(context);
        }
        catch (DbUpdateException exception) when (exception is DbUpdateConcurrencyException || UniqueViolation.IsUniqueViolation(exception))
        {
            return Changed();
        }
    }

    private static async Task<Ok<List<SceneListItem>>> ListScenes(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var scenes = await (
            from scene in db.Scenes.AsNoTracking()
            join version in db.SceneVersions
                on new { SceneId = scene.Id, Version = scene.CurrentPublishedVersion } equals new { version.SceneId, Version = (int?)version.Version } into current
            from published in current.DefaultIfEmpty()
            orderby scene.CreatedAt, scene.Id
            select new { Scene = scene, PublishedJson = published == null ? null : published.ContentJson })
            .ToListAsync(cancellationToken);

        var uses = await SceneUses.ReadAsync(db, sceneId: null, cancellationToken);

        return TypedResults.Ok(scenes
            .Select(row => SceneMapper.ToListItem(row.Scene, row.PublishedJson, uses[row.Scene.Id].ToList()))
            .ToList());
    }

    private static async Task<IResult> CreateScene(NewSceneRequest request, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var name = Trim(request.Name);
        if (SceneContentRules.CheckNewName(name) is { } nameError)
        {
            return ApiProblem.BadRequest(nameError);
        }

        if (await db.Scenes.CountAsync(cancellationToken) >= SceneContentRules.MaxScenes)
        {
            return ApiProblem.BadRequest(SceneContentRules.TooManyScenes);
        }

        var draftJson = SceneJson.Write(SceneContentRules.Blank);
        if (request.CopyOf is { } copyOf)
        {
            var copied = await db.Scenes.Where(scene => scene.Id == copyOf).Select(scene => scene.DraftJson).FirstOrDefaultAsync(cancellationToken);
            if (copied is null)
            {
                return SceneNotFound();
            }

            draftJson = copied;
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

        return TypedResults.Created((string?)null, await ToResponseAsync(db, added, cancellationToken));
    }

    private static async Task<IResult> GetScene(Guid id, DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        await FindAsync(db, id, cancellationToken) is { } scene
            ? TypedResults.Ok(await ToResponseAsync(db, scene, cancellationToken))
            : SceneNotFound();

    private static async Task<IResult> SaveDraft(Guid id, SceneDraftRequest request, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var scene = await FindAsync(db, id, cancellationToken);
        if (scene is null)
        {
            return SceneNotFound();
        }

        if (request.DraftUpdatedAt != scene.DraftUpdatedAt)
        {
            return Changed();
        }

        var name = Trim(request.Name);
        if (SceneContentRules.CheckDraftName(name) is { } nameError)
        {
            return ApiProblem.BadRequest(nameError);
        }

        if (SceneContentRules.Read(request.Content) is not { } content)
        {
            return ApiProblem.BadRequest(SceneContentRules.InvalidScene);
        }

        SetDraft(scene, content, name);
        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(await ToResponseAsync(db, scene, cancellationToken));
    }

    private static async Task<IResult> Publish(
        Guid id,
        PublishSceneRequest request,
        DreamyLearnDbContext db,
        ScenePublisher publisher,
        CancellationToken cancellationToken)
    {
        var scene = await FindAsync(db, id, cancellationToken);
        if (scene is null)
        {
            return SceneNotFound();
        }

        // Only what the person has seen is published.
        if (request.DraftUpdatedAt != scene.DraftUpdatedAt)
        {
            return Changed();
        }

        var content = SceneJson.Read<SceneContent>(scene.DraftJson);
        var errors = SceneContentRules.CheckBeforePublishing(content, SceneMapper.NameOf(scene));
        var pictures = await publisher.FindPicturesAsync(content, cancellationToken);
        if (pictures.Missing.Count > 0 && !errors.Contains(SceneContentRules.MissingPicture))
        {
            errors.Add(SceneContentRules.MissingPicture);
        }

        if (pictures.Found.Sum(picture => picture.Bytes) > SceneContentRules.MaxPictureBytes)
        {
            errors.Add(SceneContentRules.SceneTooLarge);
        }

        if (errors.Count > 0)
        {
            return CannotPublish(errors, pictures.Missing);
        }

        await publisher.PublishAsync(scene, SceneMapper.ToFile(scene, content), pictures.Found, cancellationToken);
        return TypedResults.Ok(await ToResponseAsync(db, scene, cancellationToken));
    }

    private static async Task<IResult> Restore(Guid id, int version, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var scene = await FindAsync(db, id, cancellationToken);
        var earlier = await db.SceneVersions.AsNoTracking()
            .FirstOrDefaultAsync(candidate => candidate.SceneId == id && candidate.Version == version, cancellationToken);
        if (scene is null || earlier is null)
        {
            return SceneNotFound();
        }

        var file = SceneJson.Read<SceneFile>(earlier.ContentJson);
        SetDraft(scene, SceneMapper.ToContent(file), file.Name);
        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.Ok(await ToResponseAsync(db, scene, cancellationToken));
    }

    private static Task<IResult> Archive(Guid id, DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        SetArchivedAsync(id, archived: true, db, cancellationToken);

    private static Task<IResult> Unarchive(Guid id, DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        SetArchivedAsync(id, archived: false, db, cancellationToken);

    private static async Task<IResult> SetArchivedAsync(Guid id, bool archived, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var scene = await FindAsync(db, id, cancellationToken);
        if (scene is null)
        {
            return SceneNotFound();
        }

        // Saved before the question who uses it, so nobody can choose the scene in between.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        scene.Archived = archived;
        await db.SaveChangesAsync(cancellationToken);
        if (archived && await SceneUses.AnyAsync(db, id, cancellationToken))
        {
            return InUse();
        }

        await transaction.CommitAsync(cancellationToken);
        return TypedResults.Ok(await ToResponseAsync(db, scene, cancellationToken));
    }

    private static void SetDraft(Scene scene, SceneContent content, LocalizedTextResponse name)
    {
        scene.DraftJson = SceneJson.Write(content);
        scene.NameJson = SceneJson.Write(name);
        scene.DraftUpdatedAt = Now();
    }

    private static async Task<SceneResponse> ToResponseAsync(DreamyLearnDbContext db, Scene scene, CancellationToken cancellationToken)
    {
        var versions = await db.SceneVersions
            .Where(version => version.SceneId == scene.Id)
            .OrderByDescending(version => version.Version)
            .Select(version => new SceneVersionItem(version.Version, version.PublishedAt))
            .ToListAsync(cancellationToken);
        var publishedJson = await db.SceneVersions
            .Where(version => version.SceneId == scene.Id && version.Version == scene.CurrentPublishedVersion)
            .Select(version => version.ContentJson)
            .FirstOrDefaultAsync(cancellationToken);
        var uses = await SceneUses.ReadAsync(db, scene.Id, cancellationToken);
        return SceneMapper.ToResponse(scene, publishedJson, versions, uses[scene.Id].ToList());
    }

    private static Task<Scene?> FindAsync(DreamyLearnDbContext db, Guid id, CancellationToken cancellationToken) =>
        db.Scenes.FirstOrDefaultAsync(scene => scene.Id == id, cancellationToken);

    // PostgreSQL keeps millionths of a second; anything finer would never equal the stored time again.
    private static DateTimeOffset Now()
    {
        var now = DateTimeOffset.UtcNow;
        return now.AddTicks(-(now.Ticks % TimeSpan.TicksPerMicrosecond));
    }

    private static LocalizedTextResponse Trim(LocalizedTextInput? name) =>
        new(name?.En?.Trim() ?? string.Empty, name?.Vi?.Trim() ?? string.Empty);

    private static ProblemHttpResult CannotPublish(IReadOnlyList<string> errors, IReadOnlyList<string> missingMedia) =>
        TypedResults.Problem(
            title: "The scene cannot be published yet.",
            statusCode: StatusCodes.Status400BadRequest,
            extensions: new Dictionary<string, object?> { ["errors"] = errors, ["missingMedia"] = missingMedia });

    private static ProblemHttpResult Changed() =>
        ApiProblem.Create(StatusCodes.Status409Conflict, "The scene was changed a moment ago.", SceneChanged);

    private static ProblemHttpResult InUse() =>
        ApiProblem.Create(StatusCodes.Status409Conflict, "An island or a lesson uses this scene.", SceneInUse);

    private static ProblemHttpResult SceneNotFound() =>
        ApiProblem.Create(StatusCodes.Status404NotFound, "Scene not found.", NotFoundCode);
}
