using System.Text.RegularExpressions;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.ArtCorner;

// The same limits as packages/lesson-schema/src/art-corner.ts.
public static partial class ArtCornerRules
{
    public const string MissingName = "missing_name";
    public const string NameTooLong = "name_too_long";
    public const string InvalidTheme = "invalid_theme";
    public const string NoVisibleBox = "no_visible_box";
    public const string InvalidBoxId = "invalid_box_id";
    public const string TooManyBoxes = "too_many_boxes";
    public const string TooManyColors = "too_many_colors";
    public const string InvalidColor = "invalid_color";
    public const string InvalidSizes = "invalid_sizes";
    public const string TooManyPictures = "too_many_pictures";
    public const string PictureTooLarge = "picture_too_large";
    public const string UnsupportedPicture = "unsupported_picture";
    public const string OrderMismatch = "order_mismatch";
    public const string MediaNotFound = "media_not_found";

    public const int MaxPictures = 60;
    public const int MaxPictureBytes = 100 * 1024;

    internal const int MaxNameLength = 40;
    private const int MaxBoxIdLength = 64;
    internal const int MaxBoxes = 6;
    internal const int MaxColors = 12;
    internal const int MinSizes = 2;
    internal const int MaxSizes = 6;
    internal const int ThinnestCrayon = 6;
    internal const int ThickestCrayon = 180;

    public static IReadOnlyList<string> Themes { get; } = ["friends", "sea", "garden", "space", "dinosaurs", "farm", "forest", "other"];

    // A hidden picture may still wait for its names.
    public static List<string> CheckPicture(ArtName name, string? theme, bool shown)
    {
        var errors = new List<string>();
        if (IsTooLong(name))
        {
            errors.Add(NameTooLong);
        }

        if (theme is null || !Themes.Contains(theme, StringComparer.Ordinal))
        {
            errors.Add(InvalidTheme);
        }

        if (shown && !HasBothNames(name))
        {
            errors.Add(MissingName);
        }

        return errors;
    }

    public static string? CheckMedia(MediaAsset? asset) => asset switch
    {
        null => MediaNotFound,
        { Kind: not MediaKind.Image } => UnsupportedPicture,
        _ when Path.GetExtension(asset.R2Key) is not (".png" or ".webp") => UnsupportedPicture,
        { Bytes: > MaxPictureBytes } => PictureTooLarge,
        _ => null,
    };

    public static List<string> CheckKit(IReadOnlyList<CrayonBox> boxes, IReadOnlyList<int> sizes)
    {
        var errors = new List<string>();
        AddIf(errors, boxes.Count > MaxBoxes, TooManyBoxes);
        AddIf(errors, boxes.Any(box => string.IsNullOrWhiteSpace(box.Id) || box.Id.Length > MaxBoxIdLength), InvalidBoxId);
        AddIf(errors, boxes.Select(box => box.Id).Distinct(StringComparer.Ordinal).Count() < boxes.Count, InvalidBoxId);
        AddIf(errors, boxes.Any(box => box.Colors.Count > MaxColors), TooManyColors);
        AddIf(errors, boxes.Any(box => box.Colors.Any(color => color is null || !Color().IsMatch(color))), InvalidColor);
        AddIf(errors, boxes.Any(box => IsTooLong(box.Name)), NameTooLong);
        AddIf(errors, boxes.Any(box => box.Shown && !HasBothNames(box.Name)), MissingName);
        AddIf(errors, !boxes.Any(IsVisible), NoVisibleBox);
        AddIf(errors, !AreValid(sizes), InvalidSizes);
        return errors;
    }

    public static bool IsVisible(CrayonBox box) => box.Shown && box.Colors.Count > 0;

    private static bool AreValid(IReadOnlyList<int> sizes) =>
        sizes.Count is >= MinSizes and <= MaxSizes
        && sizes.All(size => size is >= ThinnestCrayon and <= ThickestCrayon)
        && sizes.Zip(sizes.Skip(1)).All(pair => pair.First < pair.Second);

    private static bool HasBothNames(ArtName name) => !string.IsNullOrWhiteSpace(name.En) && !string.IsNullOrWhiteSpace(name.Vi);

    private static bool IsTooLong(ArtName name) => name.En?.Length > MaxNameLength || name.Vi?.Length > MaxNameLength;

    private static void AddIf(List<string> errors, bool isWrong, string code)
    {
        if (isWrong && !errors.Contains(code))
        {
            errors.Add(code);
        }
    }

    [GeneratedRegex(@"\A#[0-9a-f]{6}\z")]
    private static partial Regex Color();
}
