using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Lessons.Checks;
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
    SlugTaken,
    UnreadableContent,
    NotReady,
    NotAllowed,
    ChangedSince,
    OpenVersionExists,
}

/// <param name="MadeWith">Name of the AI tool, or null for work by hand.</param>
public sealed record DraftWriter(Guid StaffId, StaffRole Role, string? MadeWith = null);

public sealed record NewLesson(Guid LevelId, LocalizedTextResponse Title, string? Slug = null, JsonElement? Content = null);

/// <param name="SeenHash">The hash of the content this change was made from. With one, a change made meanwhile is never overwritten.</param>
public sealed record DraftChange(Guid LessonId, int Version, JsonElement Content, string? SeenHash = null);

/// <param name="Details">What is wrong with the content, for <see cref="DraftProblem.UnreadableContent"/> and <see cref="DraftProblem.NotReady"/>.</param>
public readonly record struct DraftResult(LessonVersion? Version, DraftProblem? Problem, IReadOnlyList<ContentProblem>? Details = null)
{
    public static implicit operator DraftResult(LessonVersion version) => new(version, null);

    public static implicit operator DraftResult(DraftProblem problem) => new(null, problem);
}

// Everything that starts or changes a draft; who may call it is decided by the endpoints.
public sealed class LessonDraftService(DreamyLearnDbContext db, LessonReadiness readiness)
{
    private const string EmptyContentJson = "{}";
    private const int MaxNameAttempts = 5;
    // Room for a dash and a number behind a long name.
    private const int LongestSharedStart = LessonSlugMaker.MaxLength - 6;

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);

    /// <summary>Creates a lesson at the end of its level, with a first draft that belongs to its author.</summary>
    public async Task<DraftResult> CreateLessonAsync(
        NewLesson wanted,
        DraftWriter writer,
        CancellationToken cancellationToken)
    {
        var (levelId, title, chosenSlug, content) = wanted;
        if (content is { } sent && LessonContentRules.ReadDraft(sent) is { Json: null } refused)
        {
            return new(null, DraftProblem.UnreadableContent, refused.Problems);
        }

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

        var baseSlug = chosenSlug ?? LessonSlugMaker.BaseFrom(title.En);
        var sharedStart = baseSlug[..Math.Min(baseSlug.Length, LongestSharedStart)];
        for (var attempt = 1; ; attempt++)
        {
            var taken = await db.Lessons
                .Where(lesson => lesson.Slug.StartsWith(sharedStart))
                .Select(lesson => lesson.Slug)
                .ToHashSetAsync(cancellationToken);
            // Children's progress finds a lesson by its name, so a name is never used again, also not after archiving.
            if (chosenSlug is not null && taken.Contains(chosenSlug))
            {
                return DraftProblem.SlugTaken;
            }

            var slug = LessonSlugMaker.FirstFree(baseSlug, taken);
            var place = new LessonPlace(slug, level.Island, level.Sort + 1, level.ContentLanguage);
            if (content is { } own && !LessonPlacement.Fits(LessonPlacement.WithPlace(own, place), place))
            {
                return DraftProblem.PlaceMismatch;
            }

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
                ContentJson = content is { } first ? LessonJson.Write(LessonPlacement.WithPlace(first, place)) : LessonPlacement.FirstContent(place),
                Status = LessonVersionStatus.Draft,
                AuthorId = writer.StaffId,
                MadeWith = writer.MadeWith,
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

    public async Task<bool> FitsItsLevelAsync(Guid lessonId, JsonElement content, CancellationToken cancellationToken) =>
        LessonPlacement.Fits(content, await FindPlaceAsync(lessonId, cancellationToken));

    public Task<LessonPlace> FindPlaceAsync(Guid lessonId, CancellationToken cancellationToken) => (
            from lesson in db.Lessons.AsNoTracking()
            join level in db.Levels on lesson.LevelId equals level.Id
            join island in db.Islands on level.IslandId equals island.Id
            where lesson.Id == lessonId
            select new LessonPlace(lesson.Slug, island.Slug, level.Sort + 1, level.ContentLanguage))
            .FirstAsync(cancellationToken);

    public async Task<DraftResult> StartVersionAsync(Guid lessonId, DraftWriter writer, CancellationToken cancellationToken)
    {
        if (await db.Lessons.AsNoTracking().FirstOrDefaultAsync(lesson => lesson.Id == lessonId, cancellationToken) is not { } lesson)
        {
            return DraftProblem.LessonNotFound;
        }

        var versions = db.LessonVersions.AsNoTracking().Where(version => version.LessonId == lessonId);
        var lastNumber = await versions.MaxAsync(version => (int?)version.Version, cancellationToken) ?? 0;
        // An AI tool builds on what its person may read: own work and what is published, never a draft of someone else.
        var isTool = writer.MadeWith is not null;
        var latest = await versions
            .Where(version => !isTool || version.AuthorId == writer.StaffId || version.Version == lesson.CurrentPublishedVersion)
            .OrderByDescending(version => version.Version)
            .FirstOrDefaultAsync(cancellationToken);
        if (isTool && latest is null)
        {
            return DraftProblem.LessonNotFound;
        }

        if (isTool && latest!.Status is LessonVersionStatus.Draft or LessonVersionStatus.InReview)
        {
            return DraftProblem.OpenVersionExists;
        }

        var created = new LessonVersion
        {
            Id = Guid.NewGuid(),
            LessonId = lessonId,
            Version = lastNumber + 1,
            ContentJson = latest?.ContentJson ?? EmptyContentJson,
            Status = LessonVersionStatus.Draft,
            AuthorId = writer.StaffId,
            MadeWith = writer.MadeWith ?? latest?.MadeWith,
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
        DraftChange change,
        DraftWriter writer,
        CancellationToken cancellationToken)
    {
        var (lessonId, version, content, seenHash) = change;
        var stored = await db.LessonVersions.FirstOrDefaultAsync(
            candidate => candidate.LessonId == lessonId && candidate.Version == version,
            cancellationToken);
        if (stored is null)
        {
            return DraftProblem.VersionNotFound;
        }

        if (writer.Role != StaffRole.Admin && stored.AuthorId != writer.StaffId)
        {
            return DraftProblem.NotVersionAuthor;
        }

        if (stored.Status != LessonVersionStatus.Draft)
        {
            return DraftProblem.NotDraft;
        }

        if (seenHash is not null && seenHash != LessonJson.Hash(stored.ContentJson))
        {
            return DraftProblem.ChangedSince;
        }

        var (json, problems) = LessonContentRules.ReadDraft(content);
        if (json is null)
        {
            return new(null, DraftProblem.UnreadableContent, problems);
        }

        if (!await FitsItsLevelAsync(lessonId, content, cancellationToken))
        {
            return DraftProblem.PlaceMismatch;
        }

        // What was checked is saved, not what was sent.
        stored.ContentJson = json;
        stored.MadeWith = writer.MadeWith ?? stored.MadeWith;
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

    /// <summary>Sends a draft to review. This is possible only when nothing is wrong with it.</summary>
    public async Task<DraftResult> SendToReviewAsync(
        Guid lessonId,
        int version,
        string? note,
        DraftWriter writer,
        CancellationToken cancellationToken)
    {
        var stored = await db.LessonVersions.FirstOrDefaultAsync(
            candidate => candidate.LessonId == lessonId && candidate.Version == version,
            cancellationToken);
        if (stored is null)
        {
            return DraftProblem.VersionNotFound;
        }

        var decision = LessonTransitions.Allowed(stored.Status, LessonVersionStatus.InReview, writer.Role, stored.AuthorId == writer.StaffId);
        if (decision != LessonTransitionDecision.Allowed)
        {
            return DraftProblem.NotAllowed;
        }

        if (!await FitsItsLevelAsync(lessonId, JsonElement.Parse(stored.ContentJson), cancellationToken))
        {
            return DraftProblem.PlaceMismatch;
        }

        var problems = await readiness.FindProblemsAsync(stored, cancellationToken);
        if (problems.Count > 0)
        {
            return new(null, DraftProblem.NotReady, problems);
        }

        stored.Status = LessonVersionStatus.InReview;
        stored.SentAt = DateTimeOffset.UtcNow;
        stored.ReviewNote = note ?? stored.ReviewNote;
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return DraftProblem.VersionConflict;
        }

        return stored;
    }
}
