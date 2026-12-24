using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.ArtCorner;

public sealed record StoredPicture(ColoringPage Page, string MediaKey);

public sealed record StoredArtCorner(IReadOnlyList<StoredPicture> Pictures, ArtKit? Kit)
{
    public IReadOnlyList<CrayonBox> Boxes => Kit is null ? [] : ArtCornerJson.Read<IReadOnlyList<CrayonBox>>(Kit.BoxesJson);

    public IReadOnlyList<int> Sizes => Kit is null ? [] : ArtCornerJson.Read<IReadOnlyList<int>>(Kit.SizesJson);
}

public static class ArtCornerStore
{
    public static async Task<StoredArtCorner> ReadAsync(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var pictures = await (
            from page in db.ColoringPages
            join asset in db.MediaAssets on page.MediaId equals asset.Id
            orderby page.Sort, page.Id
            select new StoredPicture(page, asset.R2Key))
            .ToListAsync(cancellationToken);
        var kit = await db.ArtKits.SingleOrDefaultAsync(cancellationToken);

        return new StoredArtCorner(pictures, kit);
    }

    // What children would get now. Hidden pictures and boxes never leave the Studio.
    public static ArtCornerFile ToFile(StoredArtCorner stored) => new(
        SchemaVersion: 1,
        stored.Pictures
            .Where(picture => picture.Page.Shown)
            .Select(picture => new PublishedPicture(
                picture.Page.Id.ToString("D"),
                ArtCornerJson.Read<ArtName>(picture.Page.NameJson),
                picture.Page.Theme,
                ImageName(picture)))
            .ToList(),
        stored.Boxes
            .Where(ArtCornerRules.IsVisible)
            .Select(box => new PublishedCrayonBox(box.Id, box.Name, box.Colors))
            .ToList(),
        stored.Sizes);

    // Devices keep a picture for good, so its name belongs to the content: another file gets another name.
    public static string ImageName(StoredPicture picture) => $"{picture.Page.MediaId:D}{Path.GetExtension(picture.MediaKey)}";
}

public static class ArtCornerJson
{
    private static readonly JsonSerializerOptions _options = new(JsonSerializerDefaults.Web);

    public static string Write<T>(T value) => JsonSerializer.Serialize(value, _options);

    public static T Read<T>(string json) =>
        JsonSerializer.Deserialize<T>(json, _options) ?? throw new InvalidOperationException("The Art corner has an empty value.");
}
