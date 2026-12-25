using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Languages;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Import;

public sealed record GoalFile(string Framework, string Subject, string Level, string Code, JsonElement Name);

/// <summary>Brings in the learning goals with their names, also those that no lesson teaches yet.</summary>
public static class GoalImporter
{
    public static async Task<int> ImportAsync(DreamyLearnDbContext db, string path, CancellationToken cancellationToken)
    {
        if (!File.Exists(path))
        {
            return 0;
        }

        var goals = JsonSerializer.Deserialize<List<GoalFile>>(await File.ReadAllTextAsync(path, cancellationToken), JsonSerializerOptions.Web)
            ?? throw new InvalidOperationException($"{path} is empty.");
        var known = await db.CurriculumTags.ToDictionaryAsync(tag => (tag.Framework, tag.Code), cancellationToken);
        foreach (var goal in goals)
        {
            var name = goal.Name.GetRawText();
            // Stops the import when a name is not { en, vi }.
            _ = LocalizedTextJson.Parse(name, $"goal {goal.Code}");
            if (known.TryGetValue((goal.Framework, goal.Code), out var tag))
            {
                (tag.Subject, tag.GradeOrLevel, tag.DescriptionJson) = (goal.Subject, goal.Level, name);
                continue;
            }

            db.CurriculumTags.Add(new CurriculumTag
            {
                Id = Guid.CreateVersion7(),
                Framework = goal.Framework,
                Subject = goal.Subject,
                GradeOrLevel = goal.Level,
                Code = goal.Code,
                DescriptionJson = name,
            });
        }

        await db.SaveChangesAsync(cancellationToken);
        return goals.Count;
    }
}
