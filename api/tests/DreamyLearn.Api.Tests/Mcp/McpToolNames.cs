using System.Reflection;
using DreamyLearn.Api.Features.Mcp;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Tests.Mcp;

public static class McpToolNames
{
    public static IReadOnlyList<string> All() => typeof(McpSetup).Assembly.GetTypes()
        .SelectMany(type => type.GetMethods())
        .Select(method => method.GetCustomAttribute<McpServerToolAttribute>()?.Name)
        .OfType<string>()
        .ToList();
}
