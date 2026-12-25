using DreamyLearn.Api.Features.Proposals.Kinds;

namespace DreamyLearn.Api.Features.Proposals;

public static class ProposalSetup
{
    public static IServiceCollection AddProposals(this IServiceCollection services) => services
        .AddScoped<IProposalKind, SceneProposal>()
        .AddScoped<IProposalKind, ColoringPictureProposal>()
        .AddScoped<IProposalKind, CrayonsProposal>()
        .AddScoped<IProposalKind, LevelProposal>()
        .AddScoped<IProposalKind, IdeaProposal>()
        .AddScoped<ProposalService>();
}
