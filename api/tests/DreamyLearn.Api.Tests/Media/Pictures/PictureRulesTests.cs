using DreamyLearn.Api.Features.Media.Pictures;

namespace DreamyLearn.Api.Tests.Media.Pictures;

/// <summary>The same pictures and numbers as in clean-lines.test.ts and remove-white.test.ts of the Studio.</summary>
public sealed class PictureRulesTests
{
    [Theory]
    [InlineData(255, 0)]
    [InlineData(0, 255)]
    [InlineData(155, 102)]
    [InlineData(220, 0)]
    public void TheLighterAPointTheClearerItGets(byte light, byte opacity)
    {
        byte[] point = [light, light, light, 255];

        LineArt.Clean(point);

        Assert.Equal([0x2f, 0x34, 0x37, opacity], point);
    }

    [Fact]
    public void ThePictureIsInTheMiddleOfThePaper()
    {
        var (x, y, width, height) = LineArt.PlaceOnPaper(2000, 1000);

        Assert.Equal([56, 378, 1288, 644], new[] { x, y, width, height }.Select(value => Math.Round(value)));
    }

    [Fact]
    public void WhiteOutsideGoesAndWhiteInsideStays()
    {
        var opacity = Opacity([".......", ".#####.", ".#####.", ".##.##.", ".#####.", ".#####.", "n......"]);

        Assert.Equal([0, 0, 0, 0, 0, 0, 0], opacity[0]);
        Assert.Equal(0, opacity[6][0]);
        Assert.Equal([0, 128, 128, 128, 128, 128, 0], opacity[1]);
        Assert.Equal([0, 128, 255, 255, 255, 128, 0], opacity[2]);
        Assert.Equal(255, opacity[3][3]);
    }

    [Fact]
    public void APictureWithoutAWhiteEdgeStaysAsItIs() =>
        Assert.All(Opacity(["###", "#.#", "###"]).SelectMany(row => row), opacity => Assert.Equal(255, opacity));

    // "." white, "#" dark, "n" nearly white.
    private static List<int[]> Opacity(string[] rows)
    {
        var width = rows[0].Length;
        var pixels = string.Concat(rows)
            .Select(point => point switch { '.' => (byte)255, 'n' => (byte)240, _ => (byte)20 })
            .SelectMany(light => new byte[] { light, light, light, 255 })
            .ToArray();
        WhiteAround.Remove(pixels, width);
        return rows.Select((_, y) => Enumerable.Range(0, width).Select(x => (int)pixels[(((y * width) + x) * 4) + 3]).ToArray()).ToList();
    }
}
