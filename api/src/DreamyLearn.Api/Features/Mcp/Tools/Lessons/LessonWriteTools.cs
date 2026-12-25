using System.ComponentModel;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Lessons.Checks;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

[McpServerToolType]
public sealed class LessonWriteTools(LessonDraftService drafts, LessonFinder finder, OpenDraftLimit limit, LessonAnswers answers)
{
    [ForArea(AiAreas.Lessons)]
    [McpServerTool(Name = "create_lesson", Title = "Create a lesson", Destructive = false, OpenWorld = false)]
    [Description("Creates a new lesson as a draft that a person will review. Read get_guide first, and look with list_lessons whether it exists already. "
        + "The draft is saved even with mistakes; the answer lists all of them, to correct with update_lesson.")]
    public async Task<CallToolResult> CreateLessonAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("Where it belongs, from list_levels.")] Guid levelId,
        [Description("The title, in both languages.")] LocalizedTextInput title,
        [Description("The lesson as the guide describes it. Leave out lessonId, island, level and contentLanguage; they come from the level.")] JsonElement content,
        [Description("Name for addresses, such as count-to-ten. Leave it out to get one from the English title.")] string? slug = null,
        CancellationToken cancellationToken = default)
    {
        var errors = LessonRequestValidator.ValidateNewLesson(new CreateLessonRequest(levelId, title, slug, content));
        if (errors.Count > 0)
        {
            return ToolAnswer.Problem(errors[0]);
        }

        var wanted = new NewLesson(levelId, new LocalizedTextResponse(title.En!.Trim(), title.Vi!.Trim()), slug, content);
        var caller = request.Caller();
        return await answers.OfAsync(
            await limit.MakeAsync(caller, () => drafts.CreateLessonAsync(wanted, WriterOf(caller), cancellationToken), cancellationToken),
            cancellationToken);
    }

    [ForArea(AiAreas.Lessons)]
    [McpServerTool(Name = "start_lesson_version", Title = "Improve a published lesson", Destructive = false, OpenWorld = false)]
    [Description("Starts a new draft of a lesson that exists, as a copy of your newest version or of the published one. Children keep the old one until a person accepts yours. "
        + "Then change it with update_lesson.")]
    public async Task<CallToolResult> StartLessonVersionAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("From list_lessons.")] Guid lessonId,
        CancellationToken cancellationToken = default)
    {
        var caller = request.Caller();
        return await answers.OfAsync(
            await limit.MakeAsync(caller, () => drafts.StartVersionAsync(lessonId, WriterOf(caller), cancellationToken), cancellationToken),
            cancellationToken);
    }

    [ForArea(AiAreas.Lessons)]
    [McpServerTool(Name = "update_lesson", Title = "Change a draft", Destructive = false, OpenWorld = false)]
    [Description("Replaces the whole content of your own draft and answers with everything that is still wrong. "
        + "Send all of the content, not only the changed part.")]
    public async Task<CallToolResult> UpdateLessonAsync(
        RequestContext<CallToolRequestParams> request,
        Guid lessonId,
        int version,
        [Description("The whole lesson.")] JsonElement content,
        [Description("contentHash of the answer you made this change from, so that a change by someone else is not lost.")] string seenHash,
        CancellationToken cancellationToken = default)
    {
        if (LessonRequestValidator.ValidateContent(content).Count > 0)
        {
            return ToolAnswer.Problem(McpErrors.InvalidContent);
        }

        var caller = request.Caller();
        if (!await finder.IsOwnAsync(caller.StaffId, lessonId, version, cancellationToken))
        {
            return ToolAnswer.Problem(McpErrors.NotFound);
        }

        var (json, problems) = LessonContentRules.ReadDraft(content);
        if (json is null)
        {
            return ToolAnswer.Problem(McpErrors.InvalidContent, problems);
        }

        var placed = LessonPlacement.WithPlace(JsonElement.Parse(json), await drafts.FindPlaceAsync(lessonId, cancellationToken));
        return await answers.OfAsync(
            await drafts.SaveAsync(new DraftChange(lessonId, version, placed, seenHash), WriterOf(caller), cancellationToken),
            cancellationToken);
    }

    [ForArea(AiAreas.Lessons)]
    [McpServerTool(Name = "submit_lesson", Title = "Send a draft to review", Destructive = false, OpenWorld = false)]
    [Description("Sends your own draft to a person for review. This works only when nothing is wrong with it. "
        + "Later, list_my_work shows the decision and the note of the reviewer.")]
    public async Task<CallToolResult> SubmitLessonAsync(
        RequestContext<CallToolRequestParams> request,
        Guid lessonId,
        int version,
        CancellationToken cancellationToken = default)
    {
        var caller = request.Caller();
        return await finder.IsOwnAsync(caller.StaffId, lessonId, version, cancellationToken)
            ? await answers.OfAsync(await drafts.SendToReviewAsync(lessonId, version, note: null, WriterOf(caller), cancellationToken), cancellationToken)
            : ToolAnswer.Problem(McpErrors.NotFound);
    }

    // A tool never has more rights than a contributor, whoever it works for.
    private static DraftWriter WriterOf(McpCaller caller) => new(caller.StaffId, StaffRole.Contributor, caller.Client);
}
