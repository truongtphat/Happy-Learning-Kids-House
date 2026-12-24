using System.Security.Claims;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Curriculum;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Packs;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

public static class LessonEndpoints
{
    private const int MaxListedLessons = 1_000;
    private const string NotFoundCode = "not_found";
    private const string InvalidTransitionCode = "invalid_transition";
    private const string ReviewerIsAuthorCode = "reviewer_is_author";
    private const string NotDraftCode = "not_draft";
    private const string NotVersionAuthorCode = "not_version_author";
    private const string VersionConflictCode = "version_conflict";
    private const string PlaceMismatchCode = "lesson_place_mismatch";

    public static IEndpointRouteBuilder MapLessonEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/lessons")
            .WithTags("Staff Lessons")
            .RequireAuthorization(StaffPolicies.StaffOnly);

        group.MapGet("", ListLessons)
            .WithName("ListStaffLessons")
            .Produces<LessonListResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        group.MapPost("", CreateLesson)
            .WithName("CreateStaffLesson")
            .RequireAuthorization(StaffPolicies.StaffAuthor)
            .Produces<LessonDetailResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapGet("/{lessonId:guid}", GetLesson)
            .WithName("GetStaffLesson")
            .Produces<LessonDetailResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapGet("/{lessonId:guid}/versions/{version:int}", GetVersion)
            .WithName("GetStaffLessonVersion")
            .Produces<LessonVersionResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPost("/{lessonId:guid}/versions", CreateVersion)
            .WithName("CreateStaffLessonVersion")
            .RequireAuthorization(StaffPolicies.StaffAuthor)
            .Produces<LessonVersionResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapPut("/{lessonId:guid}/versions/{version:int}", UpdateVersionContent)
            .WithName("UpdateStaffLessonVersion")
            .RequireAuthorization(StaffPolicies.StaffAuthor)
            .Produces<LessonVersionResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapPost("/{lessonId:guid}/versions/{version:int}/transition", TransitionVersion)
            .WithName("TransitionStaffLessonVersion")
            .Produces<LessonVersionSummaryResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);

        return endpoints;
    }

    private static async Task<IResult> ListLessons(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var orderedLessons =
            from lesson in db.Lessons.AsNoTracking()
            join level in db.Levels on lesson.LevelId equals level.Id
            join island in db.Islands on level.IslandId equals island.Id
            orderby island.Sort, island.Slug, level.Sort, level.Id, lesson.Sort, lesson.Slug
            select new
            {
                lesson.Id,
                lesson.Slug,
                lesson.LevelId,
                lesson.TitleJson,
                lesson.CurrentPublishedVersion,
                Latest = lesson.Versions
                    .OrderByDescending(version => version.Version)
                    .Select(version => new { version.Version, version.Status, version.AuthorId })
                    .FirstOrDefault(),
                IslandSlug = island.Slug,
                IslandNameJson = island.NameJson,
                LevelTitleJson = level.TitleJson,
                IslandSort = island.Sort,
                LevelSort = level.Sort,
                LessonSort = lesson.Sort,
                level.ContentLanguage,
            };
        var lessons = await orderedLessons.Take(MaxListedLessons + 1).ToListAsync(cancellationToken);

        var responses = lessons
            .Take(MaxListedLessons)
            .Select(lesson => new LessonListItemResponse(
                lesson.Id,
                lesson.Slug,
                lesson.LevelId,
                LocalizedTextJson.Parse(lesson.TitleJson, $"lesson {lesson.Id}"),
                lesson.CurrentPublishedVersion,
                lesson.Latest?.Version,
                lesson.Latest is null ? null : LessonVersionStatusNames.ToWireName(lesson.Latest.Status),
                lesson.Latest?.AuthorId,
                lesson.IslandSlug,
                LocalizedTextJson.Parse(lesson.IslandNameJson, $"lesson {lesson.Id}"),
                LocalizedTextJson.Parse(lesson.LevelTitleJson, $"lesson {lesson.Id}"),
                lesson.IslandSort,
                lesson.LevelSort,
                lesson.LessonSort,
                lesson.ContentLanguage))
            .ToList();

        return TypedResults.Ok(new LessonListResponse(responses, HasMore: lessons.Count > MaxListedLessons));
    }

    private static async Task<IResult> GetLesson(
        Guid lessonId,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var detail = await ReadDetailAsync(db, lessonId, cancellationToken);
        return detail is null ? LessonNotFound() : TypedResults.Ok(detail);
    }

    private static async Task<IResult> CreateLesson(
        CreateLessonRequest request,
        ClaimsPrincipal user,
        LessonDraftService drafts,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = LessonRequestValidator.ValidateTitle(request.Title);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var title = new LocalizedTextResponse(request.Title!.En!.Trim(), request.Title.Vi!.Trim());
        var (created, problem) = await drafts.CreateLessonAsync(request.LevelId, title, user.GetStaffId(), cancellationToken);
        return created is null
            ? DraftNotPossible(problem)
            : TypedResults.Created(
                $"/staff/lessons/{created.LessonId}",
                await ReadDetailAsync(db, created.LessonId, cancellationToken));
    }

    private static async Task<LessonDetailResponse?> ReadDetailAsync(DreamyLearnDbContext db, Guid lessonId, CancellationToken cancellationToken)
    {
        var found = await (
            from candidate in db.Lessons.AsNoTracking()
            join level in db.Levels on candidate.LevelId equals level.Id
            where candidate.Id == lessonId
            select new { Lesson = candidate, level.ContentLanguage })
            .FirstOrDefaultAsync(cancellationToken);
        if (found is null)
        {
            return null;
        }

        var lesson = found.Lesson;

        // Full version rows are loaded but ContentJson is not returned; the content endpoint serves it.
        var versions = await db.LessonVersions
            .AsNoTracking()
            .Where(version => version.LessonId == lessonId)
            .OrderBy(version => version.Version)
            .ToListAsync(cancellationToken);

        return new LessonDetailResponse(
            lesson.Id,
            lesson.Slug,
            lesson.LevelId,
            LocalizedTextJson.Parse(lesson.TitleJson, $"lesson {lesson.Id}"),
            lesson.CurrentPublishedVersion,
            versions.Select(LessonResponseMapper.ToSummary).ToList(),
            found.ContentLanguage);
    }

    private static async Task<IResult> GetVersion(
        Guid lessonId,
        int version,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var stored = await FindVersionAsync(db, lessonId, version, cancellationToken);
        return stored is null
            ? VersionNotFound()
            : TypedResults.Ok(LessonResponseMapper.ToVersionResponse(stored));
    }

    private static async Task<IResult> CreateVersion(
        Guid lessonId,
        ClaimsPrincipal user,
        LessonDraftService drafts,
        CancellationToken cancellationToken)
    {
        var (created, problem) = await drafts.StartVersionAsync(lessonId, user.GetStaffId(), cancellationToken);
        return created is null
            ? DraftNotPossible(problem)
            : TypedResults.Created(
                $"/staff/lessons/{lessonId}/versions/{created.Version}",
                LessonResponseMapper.ToVersionResponse(created));
    }

    private static async Task<IResult> UpdateVersionContent(
        Guid lessonId,
        int version,
        LessonVersionContentRequest request,
        ClaimsPrincipal user,
        LessonDraftService drafts,
        CancellationToken cancellationToken)
    {
        var errors = LessonRequestValidator.ValidateContent(request.Content);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var (saved, problem) = await drafts.SaveAsync(
            lessonId, version, request.Content, user.GetStaffId(), user.GetStaffRole(), cancellationToken);
        return saved is null
            ? DraftNotPossible(problem)
            : TypedResults.Ok(LessonResponseMapper.ToVersionResponse(saved));
    }

    private static async Task<IResult> TransitionVersion(
        Guid lessonId,
        int version,
        LessonTransitionRequest request,
        LessonPublicationService publication,
        LessonDraftService drafts,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = LessonRequestValidator.ValidateTransition(request);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        if (!LessonVersionStatusNames.TryParse(request.To, out var target))
        {
            return InvalidRequest([LessonRequestValidator.InvalidStatus]);
        }

        var stored = await FindVersionAsync(db, lessonId, version, cancellationToken);
        if (stored is null)
        {
            return VersionNotFound();
        }

        var staffId = user.GetStaffId();
        var decision = LessonTransitions.Allowed(stored.Status, target, user.GetStaffRole(), stored.AuthorId == staffId);
        if (decision == LessonTransitionDecision.ReviewerIsAuthor)
        {
            return Problem(StatusCodes.Status409Conflict, "A reviewer cannot publish a version they authored.", [ReviewerIsAuthorCode]);
        }

        if (decision != LessonTransitionDecision.Allowed)
        {
            return Problem(StatusCodes.Status409Conflict, "This status change is not allowed.", [InvalidTransitionCode]);
        }

        if (target is LessonVersionStatus.InReview or LessonVersionStatus.Published
            && !await drafts.FitsItsLevelAsync(lessonId, JsonElement.Parse(stored.ContentJson), cancellationToken))
        {
            return DraftNotPossible(DraftProblem.PlaceMismatch);
        }

        stored.Status = target;
        if (request.Note is not null)
        {
            stored.ReviewNote = request.Note;
        }

        try
        {
            if (target == LessonVersionStatus.Published)
            {
                var lesson = await db.Lessons.FirstAsync(candidate => candidate.Id == lessonId, cancellationToken);
                stored.ReviewerId = staffId;
                stored.PublishedAt = DateTimeOffset.UtcNow;
                lesson.CurrentPublishedVersion = stored.Version;
                await LessonCurriculumSync.SyncAsync(db, lesson.Id, stored.ContentJson, cancellationToken);
                await publication.PublishAsync(lesson, stored, cancellationToken);
            }
            else if (target == LessonVersionStatus.Archived)
            {
                var lesson = await db.Lessons.FirstAsync(candidate => candidate.Id == lessonId, cancellationToken);
                await publication.ArchiveAsync(lesson, stored, cancellationToken);
            }
            else
            {
                await db.SaveChangesAsync(cancellationToken);
            }
        }
        catch (PackBuildException exception)
        {
            return PackBuildProblem(exception);
        }
        catch (DbUpdateConcurrencyException)
        {
            return VersionConflict();
        }

        return TypedResults.Ok(LessonResponseMapper.ToSummary(stored));
    }

    private static ProblemHttpResult VersionConflict() =>
        Problem(StatusCodes.Status409Conflict, "This version was changed a moment ago.", [VersionConflictCode]);

    private static ProblemHttpResult DraftNotPossible(DraftProblem? problem) => problem switch
    {
        DraftProblem.LessonNotFound => LessonNotFound(),
        DraftProblem.VersionNotFound => VersionNotFound(),
        DraftProblem.NotVersionAuthor => Problem(StatusCodes.Status403Forbidden, "Only the author or an admin can edit this version.", [NotVersionAuthorCode]),
        DraftProblem.NotDraft => Problem(StatusCodes.Status409Conflict, "Only draft versions can be edited.", [NotDraftCode]),
        DraftProblem.VersionConflict => VersionConflict(),
        DraftProblem.VersionExists => Problem(StatusCodes.Status409Conflict, "Version already exists.", [VersionConflictCode]),
        DraftProblem.LevelNotFound => Problem(StatusCodes.Status404NotFound, "Level not found.", [NotFoundCode]),
        DraftProblem.PlaceMismatch => Problem(StatusCodes.Status400BadRequest, "The lesson does not match its level.", [PlaceMismatchCode]),
        _ => throw new ArgumentOutOfRangeException(nameof(problem), problem, null),
    };

    private static Task<LessonVersion?> FindVersionAsync(
        DreamyLearnDbContext db,
        Guid lessonId,
        int version,
        CancellationToken cancellationToken) =>
        db.LessonVersions.FirstOrDefaultAsync(
            candidate => candidate.LessonId == lessonId && candidate.Version == version,
            cancellationToken);

    private static ProblemHttpResult LessonNotFound() =>
        Problem(StatusCodes.Status404NotFound, "Lesson not found.", [NotFoundCode]);

    private static ProblemHttpResult VersionNotFound() =>
        Problem(StatusCodes.Status404NotFound, "Lesson version not found.", [NotFoundCode]);

    private static ProblemHttpResult PackBuildProblem(PackBuildException exception)
    {
        var extensions = new Dictionary<string, object?> { ["errors"] = new[] { exception.Code } };
        if (exception.MissingMedia.Count > 0)
        {
            extensions["missingMedia"] = exception.MissingMedia.ToArray();
        }

        return TypedResults.Problem(
            title: "The lesson pack could not be built.",
            statusCode: exception.StatusCode,
            extensions: extensions);
    }

    private static ProblemHttpResult InvalidRequest(IReadOnlyList<string> errors) =>
        Problem(StatusCodes.Status400BadRequest, "Invalid request.", errors);

    private static ProblemHttpResult Problem(int statusCode, string title, IEnumerable<string> errors) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = errors.ToArray() });
}
