using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

public enum DraftProblem
{
    LessonNotFound,
    VersionNotFound,
    NotVersionAuthor,
    NotDraft,
    VersionConflict,
    VersionExists,
    LevelNotFound,
    PlaceMismatch,
}

public readonly record struct DraftResult(LessonVersion? Version, DraftProblem? Problem)
{
    public static implicit operator DraftResult(LessonVersion version) => new(version, null);

    public static implicit operator DraftResult(DraftProblem problem) => new(null, problem);
}

// Everything that starts or changes a draft; who may call it is decided by the endpoints.
public sealed class LessonDraftService(DreamyLearnDbContext db)
{
    private const string EmptyContentJson = "{}";
    private const int MaxNameAttempts = 5;
    // Room for a dash and a number behind a long name.
    private const int LongestSharedStart = LessonSlugMaker.MaxLength - 6;

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);

    /// <summary>Creates a lesson at the end of its level, with a first draft that belongs to its author.</summary>
    public async Task<DraftResult> CreateLessonAsync(
        Guid levelId,
        LocalizedTextResponse title,
        Guid authorId,
        CancellationToken cancellationToken)
    {
        var level = await (
            from candidate in db.Levels.AsNoTracking()
            join island in db.Islands on candidate.IslandId equals island.Id
            where candidate.Id == levelId
            select new { candidate.Sort, candidate.ContentLanguage, Island = island.Slug })
            .FirstOrDefaultAsync(cancellationToken);
        if (level is null)
        {
            return DraftProblem.LevelNotFound;
        }

        var baseSlug = LessonSlugMaker.BaseFrom(title.En);
        var sharedStart = baseSlug[..Math.Min(baseSlug.Length, LongestSharedStart)];
        for (var attempt = 1; ; attempt++)
        {
            var taken = await db.Lessons
                .Where(lesson => lesson.Slug.StartsWith(sharedStart))
                .Select(lesson => lesson.Slug)
                .ToHashSetAsync(cancellationToken);
            var slug = LessonSlugMaker.FirstFree(baseSlug, taken);
            var lastSort = await db.Lessons
                .Where(lesson => lesson.LevelId == levelId)
                .MaxAsync(lesson => (int?)lesson.Sort, cancellationToken);

            var lesson = new Lesson
            {
                Id = Guid.NewGuid(),
                LevelId = levelId,
                Slug = slug,
                Sort = (lastSort ?? -1) + 1,
                TitleJson = JsonSerializer.Serialize(title, _jsonOptions),
            };
            var draft = new LessonVersion
            {
                Id = Guid.NewGuid(),
                LessonId = lesson.Id,
                Version = 1,
                ContentJson = LessonPlacement.FirstContent(new LessonPlace(slug, level.Island, level.Sort + 1, level.ContentLanguage)),
                Status = LessonVersionStatus.Draft,
                AuthorId = authorId,
            };
            db.Lessons.Add(lesson);
            db.LessonVersions.Add(draft);

            try
            {
                await db.SaveChangesAsync(cancellationToken);
                return draft;
            }
            catch (DbUpdateException exception) when (UniqueViolation.IsUniqueViolation(exception))
            {
                if (attempt == MaxNameAttempts)
                {
                    return DraftProblem.VersionConflict;
                }

                // Someone took the name since it was read; the next round finds the next number.
                db.ChangeTracker.Clear();
            }
        }
    }

    public async Task<bool> FitsItsLevelAsync(Guid lessonId, JsonElement content, CancellationToken cancellationToken)
    {
        var place = await (
            from lesson in db.Lessons.AsNoTracking()
            join level in db.Levels on lesson.LevelId equals level.Id
            join island in db.Islands on level.IslandId equals island.Id
            where lesson.Id == lessonId
            select new LessonPlace(lesson.Slug, island.Slug, level.Sort + 1, level.ContentLanguage))
            .FirstAsync(cancellationToken);
        return LessonPlacement.Fits(content, place);
    }

    public async Task<DraftResult> StartVersionAsync(Guid lessonId, Guid authorId, CancellationToken cancellationToken)
    {
        if (!await db.Lessons.AnyAsync(lesson => lesson.Id == lessonId, cancellationToken))
        {
            return DraftProblem.LessonNotFound;
        }

        var latest = await db.LessonVersions
            .Where(version => version.LessonId == lessonId)
            .OrderByDescending(version => version.Version)
            .FirstOrDefaultAsync(cancellationToken);

        var created = new LessonVersion
        {
            Id = Guid.NewGuid(),
            LessonId = lessonId,
            Version = (latest?.Version ?? 0) + 1,
            ContentJson = latest?.ContentJson ?? EmptyContentJson,
            Status = LessonVersionStatus.Draft,
            AuthorId = authorId,
        };
        db.LessonVersions.Add(created);

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (UniqueViolation.IsUniqueViolation(exception))
        {
            return DraftProblem.VersionExists;
        }

        return created;
    }

    public async Task<DraftResult> SaveAsync(
        Guid lessonId,
        int version,
        JsonElement content,
        Guid staffId,
        StaffRole role,
        CancellationToken cancellationToken)
    {
        var stored = await db.LessonVersions.FirstOrDefaultAsync(
            candidate => candidate.LessonId == lessonId && candidate.Version == version,
            cancellationToken);
        if (stored is null)
        {
            return DraftProblem.VersionNotFound;
        }

        if (role != StaffRole.Admin && stored.AuthorId != staffId)
        {
            return DraftProblem.NotVersionAuthor;
        }

        if (stored.Status != LessonVersionStatus.Draft)
        {
            return DraftProblem.NotDraft;
        }

        if (!await FitsItsLevelAsync(lessonId, content, cancellationToken))
        {
            return DraftProblem.PlaceMismatch;
        }

        stored.ContentJson = content.GetRawText();
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            var isDraft = await db.LessonVersions.AnyAsync(
                candidate => candidate.Id == stored.Id && candidate.Status == LessonVersionStatus.Draft,
                cancellationToken);
            return isDraft ? DraftProblem.VersionConflict : DraftProblem.NotDraft;
        }

        return stored;
    }
}
