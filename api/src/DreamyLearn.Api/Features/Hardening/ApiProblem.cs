using Microsoft.AspNetCore.Http.HttpResults;

namespace DreamyLearn.Api.Features.Hardening;

public static class ApiProblem
{
    public static ProblemHttpResult BadRequest(string errorCode) =>
        Create(StatusCodes.Status400BadRequest, "Invalid request.", errorCode);

    public static ProblemHttpResult Create(int statusCode, string title, string errorCode) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = new[] { errorCode } });
}
