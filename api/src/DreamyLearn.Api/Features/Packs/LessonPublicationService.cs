using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Summary;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Packs;

// Publishing and archiving change the database and the pack files together: one transaction, so a failed build leaves the version in review.
public sealed class LessonPublicationService(DreamyLearnDbContext db, PackBuilder builder, CatalogPublisher catalog, LearningGoals goals)
{
    public async Task PublishAsync(Lesson lesson, LessonVersion version, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        await db.SaveChangesAsync(cancellationToken);
        var pack = await builder.BuildAsync(lesson, version, cancellationToken);
        version.PackUrl = pack.PackUrl;
        version.PackHash = pack.PackHash;
        await WaitingUploads.MoveToLibraryAsync(db, pack.MediaKeys, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        await catalog.PublishAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);
        goals.Drop();
    }

    public async Task ArchiveAsync(Lesson lesson, LessonVersion version, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);

        var wasCurrent = lesson.CurrentPublishedVersion == version.Version;
        if (wasCurrent)
        {
            lesson.CurrentPublishedVersion = await PreviousPublishedVersionAsync(lesson.Id, version.Version, cancellationToken);
        }

        await db.SaveChangesAsync(cancellationToken);
        if (wasCurrent)
        {
            await catalog.PublishAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
        goals.Drop();
    }

    private Task<int?> PreviousPublishedVersionAsync(Guid lessonId, int archivedVersion, CancellationToken cancellationToken) =>
        db.LessonVersions
            .AsNoTracking()
            .Where(candidate => candidate.LessonId == lessonId
                && candidate.Status == LessonVersionStatus.Published
                && candidate.Version < archivedVersion)
            .OrderByDescending(candidate => candidate.Version)
            .Select(candidate => (int?)candidate.Version)
            .FirstOrDefaultAsync(cancellationToken);
}
