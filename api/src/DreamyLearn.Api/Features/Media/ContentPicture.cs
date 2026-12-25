using System.Linq.Expressions;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Media;

/// <summary>A picture that a lesson or a proposal uses, for whoever reviews it.</summary>
/// <param name="File">The name in the content.</param>
/// <param name="MediaId">To load it, also while it is not in the library yet.</param>
/// <param name="Source">For an upload by an AI tool: where the picture comes from, in the words of its maker.</param>
/// <param name="DrawnWith">For an upload by an AI tool: what drew it.</param>
public sealed record ContentPicture(string File, Guid MediaId, string? Source, string? DrawnWith)
{
    public static Expression<Func<MediaAsset, ContentPicture>> Of { get; } =
        asset => new ContentPicture(PictureFiles.NameOf(asset.R2Key), asset.Id, asset.Source, asset.DrawnWith);
}
