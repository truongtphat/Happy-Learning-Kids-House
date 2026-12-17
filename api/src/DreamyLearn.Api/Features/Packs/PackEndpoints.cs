using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Packs;

public sealed record PackCheckResponse(bool Ok, IReadOnlyList<string> MissingMedia, long TotalBytes);

public static class PackEndpoints
{
    private const string NotFoundCode = "not_found";

    public static IEndpointRouteBuilder MapPackEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/staff/lessons/{lessonId:guid}/versions/{version:int}/pack-check", CheckPack)
            .WithName("CheckStaffLessonPack")
            .WithTags("Staff Packs")
            .RequireAuthorization(StaffPolicies.StaffOnly)
            .Produces<PackCheckResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound);

        return endpoints;
    }

    // Dry run: reads the database only, writes nothing.
    private static async Task<IResult> CheckPack(
        Guid lessonId,
        int version,
        DreamyLearnDbContext db,
        PackBuilder builder,
        CancellationToken cancellationToken)
    {
        var lesson = await db.Lessons.AsNoTracking().FirstOrDefaultAsync(candidate => candidate.Id == lessonId, cancellationToken);
        var lessonVersion = await db.LessonVersions.AsNoTracking()
            .FirstOrDefaultAsync(candidate => candidate.LessonId == lessonId && candidate.Version == version, cancellationToken);
        if (lesson is null || lessonVersion is null)
        {
            return TypedResults.Problem(
                title: "Lesson version not found.",
                statusCode: StatusCodes.Status404NotFound,
                extensions: new Dictionary<string, object?> { ["errors"] = new[] { NotFoundCode } });
        }

        var plan = await builder.CheckAsync(lesson, lessonVersion, cancellationToken);
        var ok = plan.MissingMedia.Count == 0 && PackPlanner.FitsBudget(plan);
        return TypedResults.Ok(new PackCheckResponse(ok, plan.MissingMedia, plan.TotalBytes));
    }
}
