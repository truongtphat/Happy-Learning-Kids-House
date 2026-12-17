using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Tts;

public sealed record TtsFailureResponse(string Key, string Code);

public sealed record TtsGenerationResponse(int Generated, int Skipped, IReadOnlyList<TtsFailureResponse> Failed);

public sealed record TtsPlanItemResponse(
    string ActivityId,
    string Slot,
    string Locale,
    Guid VoiceId,
    string Text,
    string Key,
    bool Exists);

public static class TtsEndpoints
{
    private const int MaxPlannedTextLength = 300;
    private const string NotFoundCode = "not_found";
    private const string TooManyJobsCode = "too_many_jobs";
    private const string NotConfiguredCode = "tts_not_configured";

    public static IEndpointRouteBuilder MapTtsEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/lessons/{lessonId:guid}/versions/{version:int}/tts")
            .WithTags("Staff TTS")
            .RequireAuthorization(StaffPolicies.StaffOnly);

        group.MapGet("plan", PlanSpeech)
            .WithName("PlanStaffTts")
            .Produces<IReadOnlyList<TtsPlanItemResponse>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPost("", GenerateSpeech)
            .WithName("GenerateStaffTts")
            .RequireAuthorization(StaffPolicies.StaffReviewer)
            .Produces<TtsGenerationResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        return endpoints;
    }

    private static async Task<IResult> PlanSpeech(
        Guid lessonId,
        int version,
        DreamyLearnDbContext db,
        TtsGenerator generator,
        CancellationToken cancellationToken)
    {
        var lessonVersion = await FindVersionAsync(db, lessonId, version, cancellationToken);
        if (lessonVersion is null)
        {
            return VersionNotFound();
        }

        var plan = await generator.PlanAsync(lessonVersion, cancellationToken);
        return TypedResults.Ok(plan.Select(ToPlanItem).ToList());
    }

    private static async Task<IResult> GenerateSpeech(
        Guid lessonId,
        int version,
        DreamyLearnDbContext db,
        TtsGenerator generator,
        CancellationToken cancellationToken)
    {
        var lessonVersion = await FindVersionAsync(db, lessonId, version, cancellationToken);
        if (lessonVersion is null)
        {
            return VersionNotFound();
        }

        try
        {
            var result = await generator.GenerateAsync(lessonVersion, cancellationToken);
            return TypedResults.Ok(new TtsGenerationResponse(
                result.Generated,
                result.Skipped,
                result.Failed.Select(failure => new TtsFailureResponse(failure.Key, failure.Code)).ToList()));
        }
        catch (TtsNotConfiguredException)
        {
            return Problem(StatusCodes.Status503ServiceUnavailable, "Text-to-speech is not configured.", NotConfiguredCode);
        }
        catch (TtsTooManyJobsException)
        {
            return Problem(StatusCodes.Status400BadRequest, "Too many speech jobs for one request.", TooManyJobsCode);
        }
    }

    private static Task<LessonVersion?> FindVersionAsync(
        DreamyLearnDbContext db,
        Guid lessonId,
        int version,
        CancellationToken cancellationToken) =>
        db.LessonVersions.FirstOrDefaultAsync(
            candidate => candidate.LessonId == lessonId && candidate.Version == version,
            cancellationToken);

    private static TtsPlanItemResponse ToPlanItem(TtsPlanEntry entry) => new(
        entry.Job.ActivityId,
        entry.Job.Slot,
        entry.Job.Locale,
        entry.Job.VoiceId,
        Truncate(entry.Job.Text),
        entry.Job.Key,
        entry.Exists);

    private static string Truncate(string text) =>
        text.Length <= MaxPlannedTextLength ? text : text[..MaxPlannedTextLength];

    private static ProblemHttpResult VersionNotFound() =>
        Problem(StatusCodes.Status404NotFound, "Lesson version not found.", NotFoundCode);

    private static ProblemHttpResult Problem(int statusCode, string title, string errorCode) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = new[] { errorCode } });
}
