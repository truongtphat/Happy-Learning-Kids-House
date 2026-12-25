using DreamyLearn.Api.Features.ArtCorner;

namespace DreamyLearn.Api.Features.Proposals;

public static class ProposalNames
{
    public static ArtName Trim(ArtName name) => new(name.En.Trim(), name.Vi.Trim());

    public static void Check(ArtName name, string path, ProposalProblems problems)
    {
        problems.CheckText(name.En, $"{path}.en");
        problems.CheckText(name.Vi, $"{path}.vi");
    }
}
