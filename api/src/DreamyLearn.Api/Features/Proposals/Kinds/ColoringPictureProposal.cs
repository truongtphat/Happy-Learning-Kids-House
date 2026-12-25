using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Packs;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Proposals.Kinds;

/// <param name="Picture">The file name in the library or of an own upload.</param>
public sealed record ColoringPictureContent(ArtName Name, string Theme, string Picture);

public sealed class ColoringPictureProposal(DreamyLearnDbContext db) : ProposalKind<ColoringPictureContent>(db)
{
    public override string Name => "coloring-picture";

    public override string Area => AiAreas.Coloring;

    protected override ColoringPictureContent Clean(ColoringPictureContent content) => content with { Name = ProposalNames.Trim(content.Name) };

    protected override string TitleOf(ColoringPictureContent content) => content.Name.En;

    protected override IReadOnlyList<string> PicturesOf(ColoringPictureContent content) => [content.Picture];

    // Both names are needed at once: an AI tool can always write them.
    protected override void Check(ColoringPictureContent content, ProposalProblems problems)
    {
        problems.AddRange(ArtCornerRules.CheckPicture(content.Name, content.Theme, shown: true), string.Empty);
        ProposalNames.Check(content.Name, "name", problems);
        if (!PackFileNames.IsValid(content.Picture))
        {
            problems.Add(LessonProblems.BadFileName, "picture");
        }
    }

    protected override Task CheckReferencesAsync(
        ColoringPictureContent content,
        IReadOnlyList<MediaAsset> pictures,
        ProposalProblems problems,
        CancellationToken cancellationToken)
    {
        if (pictures.Count == 1 && ArtCornerRules.CheckMedia(pictures[0]) is { } code)
        {
            problems.Add(code, "picture");
        }

        return Task.CompletedTask;
    }

    protected override async Task<Acceptance> AcceptAsync(ColoringPictureContent content, CancellationToken cancellationToken)
    {
        var key = PictureFiles.KeyOf(content.Picture);
        var mediaId = await Db.MediaAssets.Where(asset => asset.R2Key == key).Select(asset => asset.Id).SingleAsync(cancellationToken);
        var (page, errors) = await ColoringPictures.AddAsync(Db, content.Name, content.Theme, mediaId, cancellationToken);
        return page is null ? new Acceptance(errors[0]) : new Acceptance(MadeId: page.Id);
    }
}
