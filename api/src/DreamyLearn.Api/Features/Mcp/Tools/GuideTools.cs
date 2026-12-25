using System.ComponentModel;
using System.Reflection;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools;

[McpServerToolType]
public sealed class GuideTools
{
    private const string Folder = "guides/";
    private const string Ending = ".md";

    // Built into the program, so a guide always fits the rules of this version.
    private static readonly Dictionary<string, string> _guides = ReadAll();

    [ForEveryArea]
    [McpServerTool(Name = "get_guide", Title = "Read a guide", ReadOnly = true, OpenWorld = false)]
    [Description("How to make good content for DreamyLearn. Without a name it lists the guides. Read 'start' first.")]
    public static CallToolResult GetGuide([Description("Name of a guide from the list.")] string? name = null)
    {
        if (name is null)
        {
            return ToolAnswer.Of(new { guides = _guides.Keys.Order(StringComparer.Ordinal) });
        }

        return _guides.TryGetValue(name, out var text)
            ? ToolAnswer.Of(new { name, text })
            : ToolAnswer.Problem(McpErrors.NotFound);
    }

    private static Dictionary<string, string> ReadAll()
    {
        var program = Assembly.GetExecutingAssembly();
        return program.GetManifestResourceNames()
            .Where(resource => resource.StartsWith(Folder, StringComparison.Ordinal))
            .ToDictionary(
                resource => resource[Folder.Length..^Ending.Length],
                resource =>
                {
                    using var reader = new StreamReader(program.GetManifestResourceStream(resource)!);
                    return reader.ReadToEnd();
                },
                StringComparer.Ordinal);
    }
}
