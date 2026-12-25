using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Proposals;
using ModelContextProtocol.Protocol;

namespace DreamyLearn.Api.Features.Mcp.Tools;

public static class ProposalAnswer
{
    public static CallToolResult Of(ProposalResult result, AiSignInOptions options) => result.Proposal is { } proposal
        ? ToolAnswer.Of(new
        {
            id = proposal.Id,
            proposal.Kind,
            state = ProposalEndpoints.WireName(proposal.Status),
            link = $"{options.StudioOrigin}/inbox/{proposal.Id}",
            next = "A person decides. list_my_work shows the decision and the note.",
        })
        : ToolAnswer.Problem(result.Error!, result.Problems);
}
