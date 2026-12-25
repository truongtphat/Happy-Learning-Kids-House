using System.ComponentModel;
using DreamyLearn.Api.Features.Mcp.Guides;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools;

[McpServerToolType]
public sealed class GuideTools
{
    [ForEveryArea]
    [McpServerTool(Name = "get_guide", Title = "Read a guide", ReadOnly = true, OpenWorld = false)]
    [Description("How to make good content for DreamyLearn. Without a name it lists the guides. Read 'start' first.")]
    public static CallToolResult GetGuide([Description("Name of a guide from the list.")] string? name = null)
    {
        if (name is null)
        {
            return ToolAnswer.Of(new { guides = GuideLibrary.All.Select(guide => new { guide.Name, guide.About }) });
        }

        return GuideLibrary.Find(name) is { } found
            ? ToolAnswer.Of(new { found.Name, found.Text })
            : ToolAnswer.Problem(McpErrors.NotFound);
    }
}
