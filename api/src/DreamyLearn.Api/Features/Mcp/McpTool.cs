using System.Text.Json;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp;

/// <summary>What our own rules need to know about a tool.</summary>
public sealed record McpTool(string Name, IReadOnlyList<string> Areas, bool IsForEveryArea, bool OnlyReads, JsonElement Schema)
{
    public static McpTool Of(McpServerTool tool) => new(
        tool.ProtocolTool.Name,
        tool.Metadata.OfType<ForAreaAttribute>().FirstOrDefault()?.Areas ?? [],
        tool.Metadata.OfType<ForEveryAreaAttribute>().Any(),
        tool.ProtocolTool.Annotations?.ReadOnlyHint is true,
        tool.ProtocolTool.InputSchema);

    /// <summary>Unknown arguments would be left out silently; someone who sends "status" must learn that it does not count.</summary>
    public bool Accepts(IDictionary<string, JsonElement>? arguments)
    {
        var known = Schema.TryGetProperty("properties", out var properties)
            ? properties.EnumerateObject().Select(property => property.Name).ToHashSet(StringComparer.Ordinal)
            : [];
        var required = Schema.TryGetProperty("required", out var names) ? names.EnumerateArray().Select(name => name.GetString()!) : [];
        var given = arguments?.Keys.ToHashSet(StringComparer.Ordinal) ?? [];
        return given.IsSubsetOf(known) && required.All(given.Contains);
    }
}
