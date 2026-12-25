using System.ComponentModel;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Lessons.Checks;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

[McpServerToolType]
public sealed class LessonReadTools(DreamyLearnDbContext db, LessonFinder finder, LessonAnswers answers)
{
    public const int PageSize = 50;

    private const int MaxLessons = 2_000;

    [ForArea(AiAreas.Lessons)]
    [McpServerTool(Name = "list_lessons", Title = "List lessons", ReadOnly = true, OpenWorld = false)]
    [Description("Published lessons and your own, in the order children meet them. Search before you create one, so that nothing is made twice. "
        + "At most 50; ask again with nextCursor for more.")]
    public async Task<CallToolResult> ListLessonsAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("Words of the title or goal, English or Vietnamese, with or without accents. All of them must fit.")] string? search = null,
        [Description("Only this level, from list_levels.")] Guid? levelId = null,
        [Description("nextCursor of the answer before.")] Guid? cursor = null,
        CancellationToken cancellationToken = default)
    {
        var rows = await ReadRowsAsync(request.Caller().StaffId, levelId, cancellationToken);
        var words = SearchText.WordsOf(search);
        var found = rows
            .Where(row => SearchText.Contains($"{row.Slug} {row.TitleJson} {row.GoalJson}", words))
            .SkipWhile(row => cursor is not null && row.LessonId != cursor)
            .Skip(cursor is null ? 0 : 1)
            .Take(PageSize + 1)
            .ToList();
        return ToolAnswer.Of(new
        {
            lessons = found.Take(PageSize).Select(row => new
            {
                row.LessonId,
                row.Slug,
                row.LevelId,
                row.PublishedVersion,
                row.OwnVersion,
                ownState = LessonVersionStateOf(row.OwnStatus),
                content = new { title = Read(row.TitleJson), goal = Read(row.GoalJson) },
            }),
            nextCursor = found.Count > PageSize ? found[PageSize - 1].LessonId : (Guid?)null,
            note = ToolAnswer.ContentNote,
        });
    }

    [ForArea(AiAreas.Lessons)]
    [McpServerTool(Name = "get_lesson", Title = "Read a lesson", ReadOnly = true, OpenWorld = false)]
    [Description("The whole content of a published lesson or of your own version, with its state and the note of the reviewer. "
        + "Good published lessons are the best examples.")]
    public async Task<CallToolResult> GetLessonAsync(
        RequestContext<CallToolRequestParams> request,
        Guid lessonId,
        [Description("Leave it out for your newest version, or else the published one.")] int? version = null,
        CancellationToken cancellationToken = default)
    {
        var staffId = request.Caller().StaffId;
        if (await finder.FindReadableAsync(staffId, lessonId, version, cancellationToken) is not { } found)
        {
            return ToolAnswer.Problem(McpErrors.NotFound);
        }

        var isOwn = found.AuthorId == staffId;
        return ToolAnswer.Of(new
        {
            id = found.Id,
            found.LessonId,
            found.Version,
            state = LessonVersionStatusNames.ToWireName(found.Status),
            isOwn,
            contentHash = LessonJson.Hash(found.ContentJson),
            link = answers.LinkTo(found),
            reviewNote = isOwn ? found.ReviewNote : null,
            content = JsonElement.Parse(found.ContentJson),
            note = ToolAnswer.ContentNote,
        });
    }

    [ForArea(AiAreas.Lessons)]
    [McpServerTool(Name = "check_lesson", Title = "Check a lesson", ReadOnly = true, OpenWorld = false)]
    [Description("Everything that is wrong with a lesson, with the place and what to do. "
        + "create_lesson and update_lesson answer the same, so use this only for a lesson you did not just save.")]
    public async Task<CallToolResult> CheckLessonAsync(
        RequestContext<CallToolRequestParams> request,
        Guid lessonId,
        [Description("Leave it out for your newest version, or else the published one.")] int? version = null,
        CancellationToken cancellationToken = default) =>
        await finder.FindReadableAsync(request.Caller().StaffId, lessonId, version, cancellationToken) is { } found
            ? await answers.StateAsync(found, cancellationToken)
            : ToolAnswer.Problem(McpErrors.NotFound);

    // Only the goal of each lesson: the whole contents of all lessons would be megabytes.
    private Task<List<LessonRow>> ReadRowsAsync(Guid staffId, Guid? levelId, CancellationToken cancellationToken) => db.Database.SqlQuery<LessonRow>(
        $"""
        SELECT lesson.id AS lesson_id, lesson.slug, lesson.level_id, lesson.title_json::text AS title_json,
            lesson.current_published_version AS published_version, own.version AS own_version, own.status AS own_status,
            (coalesce(own.content_json, published.content_json) -> 'objective')::text AS goal_json
        FROM lesson
        JOIN level ON level.id = lesson.level_id
        JOIN island ON island.id = level.island_id
        LEFT JOIN LATERAL (
            SELECT version, status, content_json FROM lesson_version
            WHERE lesson_id = lesson.id AND author_id = {staffId}
            ORDER BY version DESC LIMIT 1) AS own ON true
        LEFT JOIN lesson_version AS published
            ON published.lesson_id = lesson.id AND published.version = lesson.current_published_version
        WHERE (own.version IS NOT NULL OR published.version IS NOT NULL)
            AND ({levelId}::uuid IS NULL OR lesson.level_id = {levelId}::uuid)
        ORDER BY island.sort, island.slug, level.sort, level.id, lesson.sort, lesson.slug
        LIMIT {MaxLessons}
        """).ToListAsync(cancellationToken);

    private static string? LessonVersionStateOf(string? status) =>
        Enum.TryParse<Data.Entities.LessonVersionStatus>(status, out var known) ? LessonVersionStatusNames.ToWireName(known) : null;

    private static JsonElement? Read(string? json) => json is null ? null : JsonElement.Parse(json);

    private sealed record LessonRow(
        Guid LessonId,
        string Slug,
        Guid LevelId,
        string TitleJson,
        int? PublishedVersion,
        int? OwnVersion,
        string? OwnStatus,
        string? GoalJson);
}
