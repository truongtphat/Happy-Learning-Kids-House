using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.ArtCorner;

public static class ColoringPictures
{
    /// <summary>Adds a hidden picture at the end.</summary>
    public static async Task<(ColoringPage? Page, IReadOnlyList<string> Errors)> AddAsync(
        DreamyLearnDbContext db,
        ArtName name,
        string? theme,
        Guid mediaId,
        CancellationToken cancellationToken)
    {
        var errors = ArtCornerRules.CheckPicture(name, theme, shown: false);
        if (await CheckMediaAsync(db, mediaId, cancellationToken) is { } mediaError)
        {
            errors.Add(mediaError);
        }

        if (await db.ColoringPages.CountAsync(cancellationToken) >= ArtCornerRules.MaxPictures)
        {
            errors.Add(ArtCornerRules.TooManyPictures);
        }

        if (errors.Count > 0)
        {
            return (null, errors);
        }

        var last = await db.ColoringPages.MaxAsync(page => (int?)page.Sort, cancellationToken);
        var added = new ColoringPage
        {
            Id = Guid.CreateVersion7(),
            NameJson = ArtCornerJson.Write(name),
            Theme = theme!,
            MediaId = mediaId,
            Shown = false,
            Sort = (last ?? 0) + 1,
            UpdatedAt = DateTimeOffset.UtcNow,
        };
        db.ColoringPages.Add(added);
        await db.SaveChangesAsync(cancellationToken);
        return (added, []);
    }

    public static async Task<string?> CheckMediaAsync(DreamyLearnDbContext db, Guid mediaId, CancellationToken cancellationToken) =>
        ArtCornerRules.CheckMedia(await db.MediaAssets.AsNoTracking().FirstOrDefaultAsync(asset => asset.Id == mediaId, cancellationToken));
}
