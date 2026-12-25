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
    public async Task<IReadOnlyList<LessonProblem>> FindProblemsAsync(LessonVersion version, CancellationToken cancellationToken)
    {
        var content = JsonElement.Parse(version.ContentJson);
        var problems = LessonContentRules.CheckForReview(content).Problems;
        if (problems.Count > 0)
        {
            return problems;
        }

        var found = new ProblemList();
        if (!await TeachesAKnownGoalAsync(version.ContentJson, cancellationToken))
        {
            found.Add(LessonProblems.UnknownGoal, "curriculum");
        }

        var lesson = await db.Lessons.AsNoTracking().FirstAsync(candidate => candidate.Id == version.LessonId, cancellationToken);
        var plan = await packs.CheckAsync(lesson, version, cancellationToken);
        foreach (var path in plan.MissingMedia.SelectMany(name => PathsOf(content, name, string.Empty)))
        {
            found.Add(LessonProblems.MissingMedia, path);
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

    private static IEnumerable<string> PathsOf(JsonElement value, string text, string path) => value.ValueKind switch
    {
        JsonValueKind.Object => value.EnumerateObject().SelectMany(property => PathsOf(property.Value, text, ContentPath.Join(path, property.Name))),
        JsonValueKind.Array => value.EnumerateArray().SelectMany((entry, index) => PathsOf(entry, text, ContentPath.Join(path, index))),
        JsonValueKind.String when value.ValueEquals(text) => [path],
        _ => [],
    };
}
