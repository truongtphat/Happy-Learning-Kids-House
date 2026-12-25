using System.Globalization;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.ArtCorner;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Proposals.Kinds;

public sealed record CrayonsContent(IReadOnlyList<CrayonBox> Boxes, IReadOnlyList<int> Sizes);

/// <summary>All boxes and sizes, because they always change together.</summary>
public sealed class CrayonsProposal(DreamyLearnDbContext db) : ProposalKind<CrayonsContent>(db)
{
    private const string NoKitYet = "none";

    public static string MarkOf(DateTimeOffset? changedAt) => changedAt?.ToString("O", CultureInfo.InvariantCulture) ?? NoKitYet;

    public override string Name => "crayons";

    public override string Area => AiAreas.Coloring;

    // A list may still hold null: the reader checks only the fields themselves.
    protected override CrayonsContent Clean(CrayonsContent content) =>
        content with { Boxes = content.Boxes.Where(box => box is not null).Select(box => box with { Name = ProposalNames.Trim(box.Name) }).ToList() };

    protected override string TitleOf(CrayonsContent content) => string.Join(", ", content.Boxes.Take(2).Select(box => box.Name.En));

    protected override void Check(CrayonsContent content, ProposalProblems problems)
    {
        problems.AddRange(ArtCornerRules.CheckKit(content.Boxes, content.Sizes), string.Empty);
        for (var index = 0; index < content.Boxes.Count; index++)
        {
            problems.CheckText(content.Boxes[index].Id, $"boxes.{index}.id");
            ProposalNames.Check(content.Boxes[index].Name, $"boxes.{index}.name", problems);
        }
    }

    protected override async Task<string?> FindMarkAsync(CrayonsContent content, CancellationToken cancellationToken)
    {
        var changedAt = await Db.ArtKits.Select(kit => (DateTimeOffset?)kit.UpdatedAt).SingleOrDefaultAsync(cancellationToken);
        return MarkOf(changedAt);
    }

    protected override async Task<Acceptance> AcceptAsync(CrayonsContent content, CancellationToken cancellationToken)
    {
        await ArtCornerEndpoints.SaveKitAsync(Db, content.Boxes, content.Sizes, cancellationToken);
        return new Acceptance();
    }
}
