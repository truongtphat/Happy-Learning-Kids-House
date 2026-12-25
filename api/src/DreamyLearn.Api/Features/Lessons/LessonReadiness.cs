using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Curriculum;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Packs;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

/// <summary>Whether a version may be reviewed and published. Every way to review and publish asks here.</summary>
public sealed class LessonReadiness(DreamyLearnDbContext db, PackBuilder packs)
{
    private const string GoalsField = "curriculum";

    public async Task<IReadOnlyList<ContentProblem>> FindProblemsAsync(LessonVersion version, CancellationToken cancellationToken)
    {
        var content = JsonElement.Parse(version.ContentJson);
        var problems = LessonContentRules.CheckForReview(content).Problems;
        var found = new ProblemList();
        found.AddRange(problems);
        if (!problems.Any(problem => problem.Path.StartsWith(GoalsField, StringComparison.Ordinal))
            && !await TeachesAKnownGoalAsync(version.ContentJson, cancellationToken))
        {
            found.Add(LessonProblems.UnknownGoal, GoalsField);
        }

        // A pack can be planned only from a correct lesson.
        if (problems.Count == 0)
        {
            var lesson = await db.Lessons.AsNoTracking().FirstAsync(candidate => candidate.Id == version.LessonId, cancellationToken);
            var plan = await packs.CheckAsync(lesson, version, cancellationToken);
            foreach (var path in plan.MissingMedia.SelectMany(name => ContentPath.Find(content, name)))
            {
                found.Add(LessonProblems.MissingMedia, path);
            }
        }

        return found.Found;
    }

    private async Task<bool> TeachesAKnownGoalAsync(string contentJson, CancellationToken cancellationToken)
    {
        var goals = LessonCurriculumSync.Parse(contentJson);
        var codes = goals.Select(goal => goal.Code).ToList();
        var known = await db.CurriculumTags.AsNoTracking()
            .Where(tag => codes.Contains(tag.Code))
            .Select(tag => new { tag.Framework, tag.Code })
            .ToListAsync(cancellationToken);
        return goals.Any(goal => known.Contains(new { goal.Framework, goal.Code }));
    }
}
