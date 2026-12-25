using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp;

public static class McpRequestExtensions
{
    /// <summary>Who calls, as <see cref="ToolGuard"/> found it. A tool that runs without the guard fails here.</summary>
    public static McpCaller Caller(this MessageContext request) => (McpCaller)request.Items[nameof(McpCaller)]!;
}
