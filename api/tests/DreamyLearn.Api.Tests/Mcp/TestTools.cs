using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Mcp;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Tests.Mcp;

/// <summary>Tools that exist only in tests, to see what the guard around them does.</summary>
[McpServerToolType]
public sealed class TestTools
{
    public const string Secret = "secret-words-of-a-person";

    [ForArea(AiAreas.Lessons)]
    [McpServerTool(Name = "for_lessons")]
    public static CallToolResult ForLessons() => ToolAnswer.Of(new { ran = true });

    [McpServerTool(Name = "without_area")]
    public static CallToolResult WithoutArea() => ToolAnswer.Of(new { ran = true });

    [ForEveryArea]
    [McpServerTool(Name = "crash")]
    public static CallToolResult Crash(string text) => throw new InvalidOperationException($"Cannot save {text}");
}
