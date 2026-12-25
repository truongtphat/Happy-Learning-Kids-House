namespace DreamyLearn.Api.Features.AiSignIn;

// Native tools run on the person's computer and wait at a local address whose port changes each time.
public sealed record AiTool(string Id, string Name, bool IsNative, IReadOnlyList<Uri> WaysBack);

// Only these can connect. Ids and ways back are the ones the makers publish at the address that is the id.
// We never fetch such an address: a caller could send any.
public static class KnownAiTools
{
    public static IReadOnlyList<AiTool> All { get; } =
    [
        new("https://claude.ai/oauth/claude-code-client-metadata", "Claude Code", IsNative: true, _localWaysBack),
        new("https://chatgpt.com/oauth/codex/client.json", "Codex", IsNative: true, _localWaysBack),
        new("https://claude.ai/oauth/mcp-oauth-client-metadata", "Claude", IsNative: false, [new Uri("https://claude.ai/api/mcp/auth_callback")]),
    ];

    private static IReadOnlyList<Uri> _localWaysBack => [new("http://localhost/callback"), new("http://127.0.0.1/callback")];

    public static AiTool? Find(string? id) => All.FirstOrDefault(tool => tool.Id == id);
}
