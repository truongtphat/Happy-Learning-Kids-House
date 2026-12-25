using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

/// <summary>Limits how many lessons made with AI tools a person has waiting. Work by hand in the Studio does not count.</summary>
public sealed class OpenDraftLimit(DreamyLearnDbContext db)
{
    public const int MaxOpen = 20;
    public const int MaxOpenOfAdmin = 10 * MaxOpen;

    /// <returns>What <paramref name="make"/> returned, or null when there is no room.</returns>
    public async Task<DraftResult?> MakeAsync(McpCaller caller, Func<Task<DraftResult>> make, CancellationToken cancellationToken)
    {
        // Drafts of one person at the same moment are counted one after the other.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtextextended({caller.StaffId.ToString()}, 1))", cancellationToken);
        var open = await db.LessonVersions.CountAsync(
            version => version.AuthorId == caller.StaffId
                && version.MadeWith != null
                && (version.Status == LessonVersionStatus.Draft || version.Status == LessonVersionStatus.InReview),
            cancellationToken);
        if (open >= (caller.Role == StaffRole.Admin ? MaxOpenOfAdmin : MaxOpen))
        {
            return null;
        }

        var result = await make();
        await transaction.CommitAsync(cancellationToken);
        return result;
    }
}
