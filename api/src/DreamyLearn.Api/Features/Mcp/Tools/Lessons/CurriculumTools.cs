using System.ComponentModel;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

[McpServerToolType]
public sealed class CurriculumTools(DreamyLearnDbContext db)
{
    [ForArea(AiAreas.Curriculum, AiAreas.Lessons)]
    [McpServerTool(Name = "list_curriculum", Title = "List learning goals", ReadOnly = true, OpenWorld = false)]
    [Description("The learning goals we know, with the number of published lessons for each. "
        + "Every lesson names at least one in its field curriculum, as framework, level and code.")]
    public async Task<CallToolResult> ListCurriculumAsync(
        [Description("Only one subject: math, english or vietnamese.")] string? subject = null,
        [Description("Only goals without any lesson: the best place to start.")] bool onlyWithoutLessons = false,
        CancellationToken cancellationToken = default)
    {
        var goals = await db.CurriculumTags.AsNoTracking()
            .Where(tag => subject == null || tag.Subject == subject)
            .OrderBy(tag => tag.Framework).ThenBy(tag => tag.Subject).ThenBy(tag => tag.GradeOrLevel).ThenBy(tag => tag.Code)
            .Select(tag => new
            {
                tag.Framework,
                tag.Subject,
                Level = tag.GradeOrLevel,
                tag.Code,
                Lessons = db.LessonCurriculums.Count(link => link.CurriculumTagId == tag.Id),
            })
            .ToListAsync(cancellationToken);
        return ToolAnswer.Of(new { goals = goals.Where(goal => !onlyWithoutLessons || goal.Lessons == 0) });
    }
}
