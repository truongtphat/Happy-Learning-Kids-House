using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Curriculum;

/// <param name="Name">Null for a goal that only came with a lesson.</param>
public sealed record GoalResponse(string Framework, string Subject, string Level, string Code, LocalizedTextResponse? Name);

public static class GoalEndpoints
{
    public static IEndpointRouteBuilder MapGoalEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/staff/goals", ListGoals)
            .WithName("ListLearningGoals")
            .WithTags("Staff Lessons")
            .RequireAuthorization(StaffPolicies.StaffOnly)
            .Produces<IReadOnlyList<GoalResponse>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        return endpoints;
    }

    public static LocalizedTextResponse? NameOf(string descriptionJson, string code) =>
        descriptionJson == LessonCurriculumSync.NoDescription ? null : LocalizedTextJson.Parse(descriptionJson, $"goal {code}");

    private static async Task<Ok<List<GoalResponse>>> ListGoals(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var goals = await db.CurriculumTags.AsNoTracking()
            .OrderBy(goal => goal.Framework).ThenBy(goal => goal.Subject).ThenBy(goal => goal.GradeOrLevel).ThenBy(goal => goal.Code)
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(goals.ConvertAll(ToResponse));
    }

    private static GoalResponse ToResponse(CurriculumTag goal) =>
        new(goal.Framework, goal.Subject, goal.GradeOrLevel, goal.Code, NameOf(goal.DescriptionJson, goal.Code));
}
