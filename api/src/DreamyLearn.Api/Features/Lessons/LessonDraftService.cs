using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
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
