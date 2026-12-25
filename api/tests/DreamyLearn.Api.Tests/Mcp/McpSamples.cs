namespace DreamyLearn.Api.Tests.Mcp;

/// <summary>A few ways to call each tool. A new tool without a sample fails the tests that try them all.</summary>
public static class McpSamples
{
    public static IReadOnlyList<object?> For(string tool, Guid staffId) => tool switch
    {
        "get_guide" => [null, new { name = "start" }],
        "list_my_work" => [new { kind = "Lessons" }, new { kind = "Proposals", cursor = staffId }],
        _ => throw new ArgumentOutOfRangeException(nameof(tool), tool, "This tool needs a sample here."),
    };
}
