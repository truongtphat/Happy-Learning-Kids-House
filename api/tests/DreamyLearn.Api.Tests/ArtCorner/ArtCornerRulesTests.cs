using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Tests.Languages;

namespace DreamyLearn.Api.Tests.ArtCorner;

public sealed class ArtCornerRulesTests
{
    private static readonly ArtName _name = new("Fish", "Cá");
    private static readonly CrayonBox _box = new("bright", new ArtName("Bright", "Rực rỡ"), ["#d8433b"], Shown: true);

    [Fact]
    public void AGoodPictureAndKitHaveNoErrors()
    {
        Assert.Empty(ArtCornerRules.CheckPicture(_name, "sea", shown: true));
        Assert.Empty(ArtCornerRules.CheckPicture(new ArtName("", ""), "sea", shown: false));
        Assert.Empty(ArtCornerRules.CheckKit([_box, _box with { Id = "empty", Colors = [], Shown = false }], [6, 180]));
    }

    [Theory]
    [InlineData("", "Cá", "sea", ArtCornerRules.MissingName)]
    [InlineData("Fish", " ", "sea", ArtCornerRules.MissingName)]
    [InlineData("Fish", "Cá", "cars", ArtCornerRules.InvalidTheme)]
    [InlineData("Fish", "Cá", null, ArtCornerRules.InvalidTheme)]
    [InlineData("A name that is longer than forty letters is", "Cá", "sea", ArtCornerRules.NameTooLong)]
    public void AWrongPictureIsRefused(string en, string vi, string? theme, string expected) =>
        Assert.Equal([expected], ArtCornerRules.CheckPicture(new ArtName(en, vi), theme, shown: true));

    [Theory]
    [InlineData(MediaKind.Image, "webp", 100 * 1024, null)]
    [InlineData(MediaKind.Image, "png", 1, null)]
    [InlineData(MediaKind.Image, "webp", (100 * 1024) + 1, ArtCornerRules.PictureTooLarge)]
    [InlineData(MediaKind.Image, "jpg", 1, ArtCornerRules.UnsupportedPicture)]
    [InlineData(MediaKind.Audio, "opus", 1, ArtCornerRules.UnsupportedPicture)]
    public void OnlySmallPngAndWebPAreAllowed(MediaKind kind, string extension, long bytes, string? expected)
    {
        var asset = new MediaAsset { Id = Guid.NewGuid(), R2Key = $"media/x.{extension}", Kind = kind, Bytes = bytes };
        Assert.Equal(expected, ArtCornerRules.CheckMedia(asset));
    }

    [Fact]
    public void AMissingFileIsNamed() => Assert.Equal(ArtCornerRules.MediaNotFound, ArtCornerRules.CheckMedia(null));

    public static TheoryData<CrayonBox[], int[], string> WrongKits => new()
    {
        { [], [6, 12], ArtCornerRules.NoVisibleBox },
        { [_box with { Shown = false }], [6, 12], ArtCornerRules.NoVisibleBox },
        { [_box with { Colors = [] }], [6, 12], ArtCornerRules.NoVisibleBox },
        { [.. Enumerable.Range(1, 7).Select(number => _box with { Id = $"box-{number}" })], [6, 12], ArtCornerRules.TooManyBoxes },
        { [_box, _box], [6, 12], ArtCornerRules.InvalidBoxId },
        { [_box with { Id = "" }], [6, 12], ArtCornerRules.InvalidBoxId },
        { [_box with { Colors = [.. Enumerable.Repeat("#d8433b", 13)] }], [6, 12], ArtCornerRules.TooManyColors },
        { [_box with { Colors = ["red"] }], [6, 12], ArtCornerRules.InvalidColor },
        { [_box with { Colors = ["#D8433B"] }], [6, 12], ArtCornerRules.InvalidColor },
        { [_box with { Colors = ["#d8433b\n"] }], [6, 12], ArtCornerRules.InvalidColor },
        { [_box with { Name = new ArtName("Bright", "") }], [6, 12], ArtCornerRules.MissingName },
        { [_box], [6], ArtCornerRules.InvalidSizes },
        { [_box], [12, 6], ArtCornerRules.InvalidSizes },
        { [_box], [5, 12], ArtCornerRules.InvalidSizes },
        { [_box], [6, 181], ArtCornerRules.InvalidSizes },
        { [_box], [6, 7, 8, 9, 10, 11, 12], ArtCornerRules.InvalidSizes },
    };

    [Theory]
    [MemberData(nameof(WrongKits))]
    public void AWrongKitIsRefused(CrayonBox[] boxes, int[] sizes, string expected) =>
        Assert.Equal([expected], ArtCornerRules.CheckKit(boxes, sizes));

    // The same example is checked by the apps' schema in packages/lesson-schema.
    [Fact]
    public void ThePublishedFileLooksLikeTheSharedExample()
    {
        var page = new ColoringPage
        {
            Id = new Guid("00000000-0000-0000-0000-000000000001"),
            MediaId = new Guid("00000000-0000-0000-0000-000000000002"),
            NameJson = ArtCornerJson.Write(new ArtName("Under the sea", "Dưới biển")),
            Theme = "sea",
            Shown = true,
            Sort = 1,
            UpdatedAt = DateTimeOffset.UnixEpoch,
        };
        var kit = new ArtKit
        {
            Id = ArtKit.OnlyId,
            BoxesJson = ArtCornerJson.Write(new[] { _box with { Colors = ["#d8433b", "#2f62ae"] }, _box with { Id = "hidden", Shown = false } }),
            SizesJson = "[12,48]",
            UpdatedAt = DateTimeOffset.UnixEpoch,
        };

        var file = ArtCornerStore.ToFile(new StoredArtCorner([new StoredPicture(page, "media/image/fish.webp")], kit));

        var example = File.ReadAllText(Path.Combine(RepositoryFolder.Root(), "packages", "lesson-schema", "src", "published-art-corner.example.json"));
        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(example), JsonNode.Parse(ArtCornerJson.Write(file))), ArtCornerJson.Write(file));
    }
}
