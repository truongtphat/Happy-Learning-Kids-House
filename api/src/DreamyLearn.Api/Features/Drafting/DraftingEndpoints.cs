using System.Text.Json;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;

namespace DreamyLearn.Api.Features.Drafting;

public sealed record DraftingResponse(JsonElement Content, string Note);

public static class DraftingEndpoints
{
    public const string DraftNote = "AI draft: review every text, translation and image.";

    private const string NotConfiguredCode = "drafting_not_configured";

    public static IEndpointRouteBuilder MapDraftingEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/staff/lessons/draft", DraftLesson)
            .WithTags("Staff Drafting")
            .WithName("DraftStaffLesson")
            .RequireAuthorization(StaffPolicies.StaffAuthor)
            .RequireRateLimiting(DraftingRateLimit.PolicyName)
            .Produces<DraftingResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .ProducesProblem(StatusCodes.Status502BadGateway)
            .ProducesProblem(StatusCodes.Status503ServiceUnavailable);

        return endpoints;
    }

    private static async Task<IResult> DraftLesson(
        DraftRequest request,
        ILessonDrafter drafter,
        CancellationToken cancellationToken)
    {
        var errors = DraftRequestValidator.Validate(request);
        if (errors.Count > 0)
        {
            return Problem(StatusCodes.Status400BadRequest, "The draft request is invalid.", errors);
        }

        try
        {
            var text = await drafter.DraftAsync(request, cancellationToken);
            var content = DraftResponseParser.Parse(text);
            return TypedResults.Ok(new DraftingResponse(content, DraftNote));
        }
        catch (DraftingNotConfiguredException)
        {
            return Problem(StatusCodes.Status503ServiceUnavailable, "AI drafting is not configured.", [NotConfiguredCode]);
        }
        catch (DraftResponseException exception)
        {
            return exception.ErrorCode == DraftResponseParser.UnsafeContent
                ? Problem(StatusCodes.Status400BadRequest, "The AI draft contains unsafe content.", [exception.ErrorCode])
                : Problem(StatusCodes.Status502BadGateway, "The AI draft could not be read.", [exception.ErrorCode]);
        }
    }

    private static ProblemHttpResult Problem(int statusCode, string title, IReadOnlyList<string> errorCodes) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = errorCodes });
}
