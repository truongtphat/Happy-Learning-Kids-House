using Microsoft.AspNetCore.Http.HttpResults;

namespace DreamyLearn.Api.Features.Hardening;

public static class ApiProblem
{
    public static ProblemHttpResult BadRequest(string errorCode) =>
        BadRequest([errorCode]);

    public static ProblemHttpResult BadRequest(IReadOnlyList<string> errorCodes) =>
        Create(StatusCodes.Status400BadRequest, "Invalid request.", errorCodes);

    public static ProblemHttpResult Create(int statusCode, string title, string errorCode) =>
        Create(statusCode, title, [errorCode]);

    private static ProblemHttpResult Create(int statusCode, string title, IReadOnlyList<string> errorCodes) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = errorCodes });
}
