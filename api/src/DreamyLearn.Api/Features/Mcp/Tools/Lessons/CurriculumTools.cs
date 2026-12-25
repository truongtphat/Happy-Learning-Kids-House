using System.ComponentModel;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Curriculum;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

[McpServerToolType]
public sealed class CurriculumTools(DreamyLearnDbContext db)
{
    [ForArea(AiAreas.Curriculum, AiAreas.Lessons)]
    [McpServerTool(Name = "list_curriculum", Title = "List learning goals", ReadOnly = true, OpenWorld = false)]
    [Description("The learning goals we know, those with the fewest published lessons first: the best place to start. "
        + "Every lesson names at least one in its field curriculum, as framework, level and code.")]
    public async Task<CallToolResult> ListCurriculumAsync(
        [Description("Only one subject: math, english or vietnamese.")] string? subject = null,
        CancellationToken cancellationToken = default)
    {
        var goals = await db.CurriculumTags.AsNoTracking()
            .Where(tag => subject == null || tag.Subject == subject)
            .Select(tag => new { Tag = tag, Lessons = db.LessonCurriculums.Count(link => link.CurriculumTagId == tag.Id) })
            .ToListAsync(cancellationToken);
        return ToolAnswer.Of(new
        {
            goals = goals
                .OrderBy(goal => goal.Lessons).ThenBy(goal => goal.Tag.Framework, StringComparer.Ordinal).ThenBy(goal => goal.Tag.Code, StringComparer.Ordinal)
                .Select(goal => new
                {
                    goal.Tag.Framework,
                    goal.Tag.Subject,
                    Level = goal.Tag.GradeOrLevel,
                    goal.Tag.Code,
                    Name = GoalEndpoints.NameOf(goal.Tag.DescriptionJson, goal.Tag.Code),
                    goal.Lessons,
                }),
        });
    }
}
