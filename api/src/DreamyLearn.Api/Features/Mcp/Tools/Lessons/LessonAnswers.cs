using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Lessons.Checks;
using ModelContextProtocol.Protocol;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

public sealed class LessonAnswers(LessonReadiness readiness, AiSignInOptions options)
{
    private const string CorrectNext = "Correct the problems with update_lesson.";
    private const string SendNext = "Nothing is wrong. Read it once more as a child would, then send it with submit_lesson.";

    /// <summary>The state of a draft with everything that is wrong, so that no second call is needed.</summary>
    public async Task<CallToolResult> StateAsync(LessonVersion version, CancellationToken cancellationToken)
    {
        var problems = await readiness.FindProblemsAsync(version, cancellationToken);
        var isDraft = version.Status == LessonVersionStatus.Draft;
        return ToolAnswer.Of(new
        {
            id = version.Id,
            version.LessonId,
            version.Version,
            state = LessonVersionStatusNames.ToWireName(version.Status),
            contentHash = LessonJson.Hash(version.ContentJson),
            link = LinkTo(version),
            problems,
            forReviewer = LessonContentRules.CheckForReview(JsonElement.Parse(version.ContentJson)).Notes,
            next = !isDraft ? null : problems.Count > 0 ? CorrectNext : SendNext,
        });
    }

    public string LinkTo(LessonVersion version) => $"{options.StudioOrigin}/inbox/lessons/{version.LessonId}/{version.Version}";

    /// <param name="result">What was made, or null when the person has too many open drafts.</param>
    /// <param name="cancellationToken">Ends the work early.</param>
    public Task<CallToolResult> OfAsync(DraftResult? result, CancellationToken cancellationToken) => result switch
    {
        null => Task.FromResult(ToolAnswer.Problem(McpErrors.TooManyDrafts)),
        { Version: { } version } => StateAsync(version, cancellationToken),
        { Problem: { } problem, Details: var details } => Task.FromResult(ToolAnswer.Problem(CodeOf(problem), details)),
        _ => throw new ArgumentException("A result has a version or a problem.", nameof(result)),
    };

    private static string CodeOf(DraftProblem problem) => problem switch
    {
        DraftProblem.LessonNotFound or DraftProblem.VersionNotFound or DraftProblem.LevelNotFound or DraftProblem.NotVersionAuthor => McpErrors.NotFound,
        DraftProblem.NotDraft or DraftProblem.NotAllowed => McpErrors.NotDraft,
        DraftProblem.ChangedSince or DraftProblem.VersionConflict or DraftProblem.VersionExists => McpErrors.ChangedSince,
        DraftProblem.OpenVersionExists => McpErrors.OpenVersionExists,
        DraftProblem.PlaceMismatch => McpErrors.PlaceMismatch,
        DraftProblem.SlugTaken => McpErrors.SlugTaken,
        DraftProblem.UnreadableContent => McpErrors.InvalidContent,
        DraftProblem.NotReady => McpErrors.NotReady,
        _ => throw new ArgumentOutOfRangeException(nameof(problem), problem, null),
    };
}
