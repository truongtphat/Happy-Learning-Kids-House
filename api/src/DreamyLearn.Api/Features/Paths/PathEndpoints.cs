using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Lessons;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Paths;

public static class PathEndpoints
{
    private const int MaxPathsPerParent = 20;
    private const string PathLimit = "path_limit";

    public static IEndpointRouteBuilder MapPathEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/paths")
            .WithTags("Paths")
            .RequireAuthorization();

        group.MapGet("", ListPaths)
            .WithName("ListPaths")
            .Produces<IReadOnlyList<PathResponse>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);
        group.MapPost("", CreatePath)
            .WithName("CreatePath")
            .Produces<PathResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapPut("/{id:guid}", UpdatePath)
            .WithName("UpdatePath")
            .Produces<PathResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapDelete("/{id:guid}", DeletePath)
            .WithName("DeletePath")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound);

        endpoints.MapPut("/children/{id:guid}/path", GivePath)
            .WithName("GivePath")
            .WithTags("Paths")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .RequireAuthorization();

        return endpoints;
    }

    private static async Task<Ok<List<PathResponse>>> ListPaths(
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        return TypedResults.Ok(await ReadPathsAsync(db, db.LearningPaths.Where(path => path.ParentId == parentId), cancellationToken));
    }

    private static async Task<IResult> CreatePath(
        PathRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var (lessonIds, problem) = await ReadRequestAsync(db, request, cancellationToken);
        if (problem is not null)
        {
            return problem;
        }

        var parentId = user.GetParentId();
        if (await db.LearningPaths.CountAsync(path => path.ParentId == parentId, cancellationToken) >= MaxPathsPerParent)
        {
            return ApiProblem.Create(StatusCodes.Status409Conflict, "Path limit reached.", PathLimit);
        }

        var now = DateTimeOffset.UtcNow;
        var path = new LearningPath
        {
            Id = Guid.NewGuid(),
            ParentId = parentId,
            Title = request.Title!.Trim(),
            CreatedAt = now,
            UpdatedAt = now,
        };
        path.Items.AddRange(ToItems(path.Id, lessonIds));
        db.LearningPaths.Add(path);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Created($"/paths/{path.Id}", new PathResponse(path.Id, path.Title, request.LessonIds!, [], path.UpdatedAt));
    }

    private static async Task<IResult> UpdatePath(
        Guid id,
        PathRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        var owned = db.LearningPaths.Where(path => path.Id == id && path.ParentId == parentId);
        if (!await owned.AnyAsync(cancellationToken))
        {
            return TypedResults.NotFound();
        }

        var (lessonIds, problem) = await ReadRequestAsync(db, request, cancellationToken);
        if (problem is not null)
        {
            return problem;
        }

        var title = request.Title!.Trim();
        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        // Updating the path first locks it, so two saves at the same moment cannot mix their lessons.
        var updated = await owned.ExecuteUpdateAsync(
            setters => setters.SetProperty(path => path.Title, title).SetProperty(path => path.UpdatedAt, now),
            cancellationToken);
        if (updated == 0)
        {
            return TypedResults.NotFound();
        }

        await db.LearningPathItems.Where(item => item.PathId == id).ExecuteDeleteAsync(cancellationToken);
        db.LearningPathItems.AddRange(ToItems(id, lessonIds));
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return TypedResults.Ok((await ReadPathsAsync(db, owned, cancellationToken)).Single());
    }

    private static async Task<IResult> DeletePath(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        var deleted = await db.LearningPaths
            .Where(path => path.Id == id && path.ParentId == parentId)
            .ExecuteDeleteAsync(cancellationToken);

        return deleted == 0 ? TypedResults.NotFound() : TypedResults.NoContent();
    }

    private static async Task<IResult> GivePath(
        Guid id,
        GivePathRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        if (!await db.ChildProfiles.AnyAsync(child => child.Id == id && child.ParentId == parentId, cancellationToken))
        {
            return TypedResults.NotFound();
        }

        if (request.PathId is not { } pathId)
        {
            await db.LearningPathChildren.Where(given => given.ChildId == id).ExecuteDeleteAsync(cancellationToken);
            return TypedResults.NoContent();
        }

        if (!await db.LearningPaths.AnyAsync(path => path.Id == pathId && path.ParentId == parentId, cancellationToken))
        {
            return TypedResults.NotFound();
        }

        var now = DateTimeOffset.UtcNow;
        if (await ReplaceGivenPathAsync(db, id, pathId, now, cancellationToken))
        {
            return TypedResults.NoContent();
        }

        db.LearningPathChildren.Add(new LearningPathChild { ChildId = id, PathId = pathId, GivenAt = now });
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (UniqueViolation.IsUniqueViolation(exception))
        {
            // Another request gave the child a path in between; the later one wins.
            await ReplaceGivenPathAsync(db, id, pathId, now, cancellationToken);
        }

        return TypedResults.NoContent();
    }

    private static async Task<bool> ReplaceGivenPathAsync(
        DreamyLearnDbContext db,
        Guid childId,
        Guid pathId,
        DateTimeOffset now,
        CancellationToken cancellationToken) =>
        await db.LearningPathChildren
            .Where(given => given.ChildId == childId)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(given => given.PathId, pathId).SetProperty(given => given.GivenAt, now),
                cancellationToken) > 0;

    private static async Task<(IReadOnlyList<Guid> LessonIds, ProblemHttpResult? Problem)> ReadRequestAsync(
        DreamyLearnDbContext db,
        PathRequest request,
        CancellationToken cancellationToken)
    {
        var errors = PathRequestValidator.Validate(request);
        if (errors.Count > 0)
        {
            return ([], ApiProblem.BadRequest(errors[0]));
        }

        var lessonIdsBySlug = await LessonSlugs.LoadLessonIdsBySlugAsync(db, request.LessonIds!, cancellationToken);
        var lessonIds = lessonIdsBySlug.Values.ToList();
        var playableCount = await ChildPathReader.Playable(db).CountAsync(lesson => lessonIds.Contains(lesson.Id), cancellationToken);
        return playableCount == request.LessonIds!.Count
            ? (request.LessonIds.Select(slug => lessonIdsBySlug[slug]).ToList(), null)
            : ([], ApiProblem.BadRequest(PathRequestValidator.InvalidLessons));
    }

    private static IEnumerable<LearningPathItem> ToItems(Guid pathId, IReadOnlyList<Guid> lessonIds) =>
        lessonIds.Select((lessonId, position) => new LearningPathItem { PathId = pathId, Position = position, LessonId = lessonId });

    private static async Task<List<PathResponse>> ReadPathsAsync(
        DreamyLearnDbContext db,
        IQueryable<LearningPath> paths,
        CancellationToken cancellationToken)
    {
        var rows = await paths
            .AsNoTracking()
            .OrderByDescending(path => path.CreatedAt)
            .Select(path => new { path.Id, path.Title, path.UpdatedAt })
            .ToListAsync(cancellationToken);
        var pathIds = rows.Select(row => row.Id).ToList();
        var lessons = await PathRows.LessonsAsync(db, pathIds, cancellationToken);
        var children = await PathRows.ChildrenAsync(db, pathIds, cancellationToken);

        return rows
            .Select(row => new PathResponse(
                row.Id,
                row.Title,
                lessons[row.Id].ToList(),
                children[row.Id].Select(given => given.ChildId).ToList(),
                row.UpdatedAt))
            .ToList();
    }
}
