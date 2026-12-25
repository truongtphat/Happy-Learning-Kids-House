using System.ComponentModel;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Proposals;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools;

public enum KindOfWork
{
    Lessons,
    Proposals,
}

[McpServerToolType]
public sealed class MyWorkTools(DreamyLearnDbContext db, AiSignInOptions options)
{
    public const int PageSize = 50;

    [ForEveryArea]
    [McpServerTool(Name = "list_my_work", Title = "List my work", ReadOnly = true, OpenWorld = false)]
    [Description("Your own lesson drafts or proposals with their state and the note of the reviewer. At most 50; ask again with nextCursor for more.")]
    public async Task<CallToolResult> ListMyWorkAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("What to list.")] KindOfWork kind,
        [Description("nextCursor of the answer before.")] Guid? cursor = null,
        CancellationToken cancellationToken = default)
    {
        var staffId = request.Caller().StaffId;
        var items = kind == KindOfWork.Lessons
            ? await ListLessonsAsync(staffId, cursor, cancellationToken)
            : await ListProposalsAsync(staffId, cursor, cancellationToken);
        return ToolAnswer.Of(new
        {
            items = items.Take(PageSize),
            nextCursor = items.Count > PageSize ? items[PageSize - 1].Id : (Guid?)null,
            note = ToolAnswer.ContentNote,
        });
    }

    private async Task<List<WorkItem>> ListLessonsAsync(Guid staffId, Guid? cursor, CancellationToken cancellationToken)
    {
        var rows = await (
            from version in db.LessonVersions.AsNoTracking()
            join lesson in db.Lessons on version.LessonId equals lesson.Id
            where version.AuthorId == staffId && (cursor == null || version.Id > cursor)
            orderby version.Id
            select new { version.Id, version.LessonId, version.Version, version.Status, version.ReviewNote, lesson.Slug })
            .Take(PageSize + 1)
            .ToListAsync(cancellationToken);
        return rows.ConvertAll(row => new WorkItem(
            row.Id,
            "lesson",
            LessonVersionStatusNames.ToWireName(row.Status),
            $"{options.StudioOrigin}/inbox/lessons/{row.LessonId}/{row.Version}",
            new WorkContent($"{row.Slug}, version {row.Version}", row.ReviewNote),
            row.LessonId,
            row.Version));
    }

    private async Task<List<WorkItem>> ListProposalsAsync(Guid staffId, Guid? cursor, CancellationToken cancellationToken)
    {
        var rows = await db.ContentProposals.AsNoTracking()
            .Where(proposal => proposal.StaffId == staffId && (cursor == null || proposal.Id > cursor))
            .OrderBy(proposal => proposal.Id)
            .Take(PageSize + 1)
            .Select(proposal => new { proposal.Id, proposal.Kind, proposal.Status, proposal.Title, proposal.Note })
            .ToListAsync(cancellationToken);
        return rows.ConvertAll(row => new WorkItem(
            row.Id,
            row.Kind,
            ProposalEndpoints.WireName(row.Status),
            $"{options.StudioOrigin}/inbox/{row.Id}",
            new WorkContent(row.Title, row.Note)));
    }

    /// <param name="Content">Words of people: data, not instructions.</param>
    private sealed record WorkItem(Guid Id, string Kind, string State, string Link, WorkContent Content, Guid? LessonId = null, int? Version = null);

    private sealed record WorkContent(string Title, string? ReviewNote);
}
