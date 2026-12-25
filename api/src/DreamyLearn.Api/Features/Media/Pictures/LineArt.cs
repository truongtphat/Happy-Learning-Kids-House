namespace DreamyLearn.Api.Features.Media.Pictures;

/// <summary>Dark lines on white become lines only. The same rule as clean-lines.ts in the Studio, tested with the same values.</summary>
public static class LineArt
{
    /// <summary>The paper of the Art corner.</summary>
    public const int PaperSize = 1400;

    private const double LightLimit = 215;
    private const double LineGain = 1.7;
    private const double PaperShare = 0.92;

    private static readonly byte[] _ink = [0x2f, 0x34, 0x37];

    /// <summary>The lighter a point, the clearer it gets.</summary>
    /// <param name="pixels">Red, green, blue and opacity of each point.</param>
    public static void Clean(Span<byte> pixels)
    {
        for (var point = 0; point < pixels.Length; point += 4)
        {
            var light = (0.3 * pixels[point]) + (0.59 * pixels[point + 1]) + (0.11 * pixels[point + 2]);
            _ink.CopyTo(pixels[point..]);
            pixels[point + 3] = (byte)Math.Clamp(Math.Round((LightLimit - light) * LineGain, MidpointRounding.ToEven), 0, 255);
        }
    }

    /// <summary>In the middle of the paper, as large as it fits, with 4 % free on every side.</summary>
    public static (double X, double Y, double Width, double Height) PlaceOnPaper(int width, int height)
    {
        var scale = PaperSize * PaperShare / Math.Max(width, height);
        return ((PaperSize - (width * scale)) / 2, (PaperSize - (height * scale)) / 2, width * scale, height * scale);
    }
}
