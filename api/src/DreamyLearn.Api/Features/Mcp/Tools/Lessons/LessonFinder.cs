using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

/// <summary>Finds only what this person may read: their own versions and what is published. Anything else is like an unknown id.</summary>
public sealed class LessonFinder(DreamyLearnDbContext db)
{
    /// <param name="staffId">Who asks.</param>
    /// <param name="lessonId">The lesson.</param>
    /// <param name="version">A version, or null for the newest that may be read.</param>
    /// <param name="cancellationToken">Ends the work early.</param>
    public Task<LessonVersion?> FindReadableAsync(Guid staffId, Guid lessonId, int? version, CancellationToken cancellationToken) => (
        from candidate in db.LessonVersions.AsNoTracking()
        join lesson in db.Lessons on candidate.LessonId equals lesson.Id
        where candidate.LessonId == lessonId
            && (version == null || candidate.Version == version)
            && (candidate.AuthorId == staffId || candidate.Version == lesson.CurrentPublishedVersion)
        orderby candidate.Version descending
        select candidate).FirstOrDefaultAsync(cancellationToken);

    /// <summary>Also for an admin only their own: work of others is changed in the Studio, not by a tool.</summary>
    public Task<bool> IsOwnAsync(Guid staffId, Guid lessonId, int version, CancellationToken cancellationToken) =>
        db.LessonVersions.AnyAsync(
            candidate => candidate.LessonId == lessonId && candidate.Version == version && candidate.AuthorId == staffId,
            cancellationToken);
}
