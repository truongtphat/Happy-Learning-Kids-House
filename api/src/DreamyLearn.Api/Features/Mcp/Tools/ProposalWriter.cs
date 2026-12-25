using System.Text.Json;
using System.Text.Json.Serialization;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Proposals;
using ModelContextProtocol.Protocol;

namespace DreamyLearn.Api.Features.Mcp.Tools;

/// <summary>Turns the arguments of a tool into a proposal. Its kind checks the content, so a tool only passes it on.</summary>
public sealed class ProposalWriter(ProposalService proposals, AiSignInOptions options)
{
    private static readonly JsonSerializerOptions _withoutEmpty = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    /// <param name="caller">Who proposes it.</param>
    /// <param name="kind">The name of the kind.</param>
    /// <param name="content">The fields of its content.</param>
    /// <param name="basedOn">The mark that came with what the tool read before.</param>
    /// <param name="cancellationToken">Ends the work early.</param>
    public async Task<CallToolResult> CreateAsync<T>(McpCaller caller, string kind, T content, string? basedOn, CancellationToken cancellationToken) => ProposalAnswer.Of(
        await proposals.CreateAsync(MakerOf(caller), kind, JsonSerializer.SerializeToElement(content, _withoutEmpty), basedOn, cancellationToken),
        options);

    public async Task<CallToolResult> UpdateAsync(McpCaller caller, Guid id, JsonElement content, string? basedOn, CancellationToken cancellationToken) => ProposalAnswer.Of(
        await proposals.UpdateAsync(MakerOf(caller), id, content, basedOn, cancellationToken),
        options);

    public async Task<CallToolResult> WithdrawAsync(McpCaller caller, Guid id, CancellationToken cancellationToken) => ProposalAnswer.Of(
        await proposals.WithdrawAsync(MakerOf(caller), id, cancellationToken),
        options);

    private static ProposalMaker MakerOf(McpCaller caller) => new(caller.StaffId, caller.Role, caller.Client);
}
