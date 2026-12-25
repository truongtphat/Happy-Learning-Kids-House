using System.ComponentModel;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Proposals;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Design;

[McpServerToolType]
public sealed class ProposalTools(DreamyLearnDbContext db, ProposalService kinds, ProposalWriter proposals)
{
    [ForArea(AiAreas.Ideas)]
    [McpServerTool(Name = "propose_idea", Title = "Propose an idea", Destructive = false, OpenWorld = false)]
    [Description("Proposes something that needs code, such as a new island, activity type or feature. Plain text only. "
        + "A person reads it; list_my_work shows the answer.")]
    public Task<CallToolResult> ProposeIdeaAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("At most 120 characters.")] string title,
        [Description("What it is, why children need it, and open questions. At most 10,000 characters.")] string text,
        CancellationToken cancellationToken = default) =>
        proposals.CreateAsync(request.Caller(), "idea", new { title, text }, basedOn: null, cancellationToken);

    [ForEveryArea]
    [McpServerTool(Name = "update_proposal", Title = "Change a proposal", Destructive = false, OpenWorld = false)]
    [Description("Replaces the whole content of your own open proposal.")]
    public async Task<CallToolResult> UpdateProposalAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("From the answer when you proposed it, or from list_my_work.")] Guid proposalId,
        [Description("All fields that the tool took when you proposed it, except marks and versions.")] JsonElement content,
        [Description("The mark or version of what you read before this change, as when proposing.")] string? basedOn = null,
        CancellationToken cancellationToken = default)
    {
        var caller = request.Caller();
        var kind = await db.ContentProposals
            .Where(proposal => proposal.Id == proposalId && proposal.StaffId == caller.StaffId)
            .Select(proposal => proposal.Kind)
            .FirstOrDefaultAsync(cancellationToken);
        if (kind is null)
        {
            return ToolAnswer.Problem(McpErrors.NotFound);
        }

        // The area may have been taken away since.
        return kinds.FindKind(kind) is { } known && caller.Areas.Contains(known.Area)
            ? await proposals.UpdateAsync(caller, proposalId, content, basedOn, cancellationToken)
            : ToolAnswer.Problem(McpErrors.AreaMissing);
    }

    [ForEveryArea]
    [McpServerTool(Name = "withdraw_proposal", Title = "Take a proposal back", Destructive = true, OpenWorld = false)]
    [Description("Takes your own open proposal back, so nobody has to decide it.")]
    public Task<CallToolResult> WithdrawProposalAsync(
        RequestContext<CallToolRequestParams> request,
        Guid proposalId,
        CancellationToken cancellationToken = default) => proposals.WithdrawAsync(request.Caller(), proposalId, cancellationToken);
}
