using DreamyLearn.Api.Data.Entities;
using SkiaSharp;

namespace DreamyLearn.Api.Features.Media.Pictures;

public sealed record CleanPicture(byte[]? WebP, string? Error = null);

/// <summary>Draws a picture from outside again and keeps only that: no place, camera, author or other hidden data.</summary>
public sealed class PictureCleaner : IDisposable
{
    public const string UnsupportedMedia = "unsupported_media";
    public const string TooManyPoints = "picture_too_many_points";
    public const string TooDetailed = "picture_too_detailed";

    public const int MaxSide = 4096;

    private static readonly SKSamplingOptions _smooth = new(SKFilterMode.Linear, SKMipmapMode.Linear);

    // An unpacked picture can take 85 MB, and the server is small.
    private readonly SemaphoreSlim _oneAtATime = new(1);

    public async Task<CleanPicture> CleanAsync(byte[] file, PictureUse use, CancellationToken cancellationToken)
    {
        // Only the three kinds: the package could open more.
        if (MediaSniffer.Detect(file.AsSpan(0, Math.Min(file.Length, MediaSniffer.HeaderLength))) is not { Kind: MediaKind.Image })
        {
            return new CleanPicture(null, UnsupportedMedia);
        }

        await _oneAtATime.WaitAsync(cancellationToken);
        try
        {
            return Clean(file, use);
        }
        finally
        {
            _oneAtATime.Release();
        }
    }

    public void Dispose() => _oneAtATime.Dispose();

    private static CleanPicture Clean(byte[] file, PictureUse use)
    {
        using var data = SKData.CreateCopy(file);
        using var codec = SKCodec.Create(data);
        if (codec is null)
        {
            return new CleanPicture(null, UnsupportedMedia);
        }

        // This is what the file says about itself. Nothing is unpacked yet.
        if (codec.Info.Width > MaxSide || codec.Info.Height > MaxSide)
        {
            return new CleanPicture(null, TooManyPoints);
        }

        using var colors = SKColorSpace.CreateSrgb();
        using var read = new SKBitmap(new SKImageInfo(codec.Info.Width, codec.Info.Height, SKColorType.Rgba8888, SKAlphaType.Premul, colors));
        if (codec.GetPixels(read.Info, read.GetPixels()) != SKCodecResult.Success)
        {
            return new CleanPicture(null, UnsupportedMedia);
        }

        using var drawn = Draw(read, codec.EncodedOrigin, use);
        ApplyRule(drawn, use);
        return Encode(drawn, PictureLimits.Of(use));
    }

    private static SKBitmap Draw(SKBitmap read, SKEncodedOrigin origin, PictureUse use)
    {
        var isOnItsSide = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var (width, height) = isOnItsSide ? (read.Height, read.Width) : (read.Width, read.Height);
        var (paper, place) = PlaceOf(width, height, use);

        using var drawn = new SKBitmap(new SKImageInfo(paper.Width, paper.Height, SKColorType.Rgba8888, SKAlphaType.Premul, read.ColorSpace));
        using (var canvas = new SKCanvas(drawn))
        using (var image = SKImage.FromBitmap(read))
        {
            canvas.Clear(use == PictureUse.Coloring ? SKColors.White : SKColors.Transparent);
            canvas.Translate(place.Left, place.Top);
            canvas.Scale(place.Width / width, place.Height / height);
            canvas.Concat(Upright(origin, read.Width, read.Height));
            canvas.DrawImage(image, 0, 0, _smooth);
        }

        // The rules need the real colors of half-clear points.
        var plain = new SKBitmap(drawn.Info.WithAlphaType(SKAlphaType.Unpremul));
        using var pixels = drawn.PeekPixels();
        pixels.ReadPixels(plain.Info, plain.GetPixels(), plain.RowBytes);
        return plain;
    }

    private static (SKSizeI Paper, SKRect Place) PlaceOf(int width, int height, PictureUse use)
    {
        if (use == PictureUse.Coloring)
        {
            var (x, y, placedWidth, placedHeight) = LineArt.PlaceOnPaper(width, height);
            return (new SKSizeI(LineArt.PaperSize, LineArt.PaperSize), SKRect.Create((float)x, (float)y, (float)placedWidth, (float)placedHeight));
        }

        var scale = Math.Min(1, (double)PictureLimits.Of(use).Side / Math.Max(width, height));
        var paper = new SKSizeI(Fit(width), Fit(height));
        return (paper, SKRect.Create(paper.Width, paper.Height));

        int Fit(int side) => Math.Max(1, (int)Math.Round(side * scale));
    }

    // Phones store a photo as the camera was held, with a note how to turn it. The note is not kept, so the picture is turned.
    private static SKMatrix Upright(SKEncodedOrigin origin, int width, int height) => origin switch
    {
        SKEncodedOrigin.TopRight => new SKMatrix(-1, 0, width, 0, 1, 0, 0, 0, 1),
        SKEncodedOrigin.BottomRight => new SKMatrix(-1, 0, width, 0, -1, height, 0, 0, 1),
        SKEncodedOrigin.BottomLeft => new SKMatrix(1, 0, 0, 0, -1, height, 0, 0, 1),
        SKEncodedOrigin.LeftTop => new SKMatrix(0, 1, 0, 1, 0, 0, 0, 0, 1),
        SKEncodedOrigin.RightTop => new SKMatrix(0, -1, height, 1, 0, 0, 0, 0, 1),
        SKEncodedOrigin.RightBottom => new SKMatrix(0, -1, height, -1, 0, width, 0, 0, 1),
        SKEncodedOrigin.LeftBottom => new SKMatrix(0, 1, 0, -1, 0, width, 0, 0, 1),
        _ => SKMatrix.Identity,
    };

    private static void ApplyRule(SKBitmap picture, PictureUse use)
    {
        if (use == PictureUse.Coloring)
        {
            LineArt.Clean(picture.GetPixelSpan());
        }
        else if (use == PictureUse.Friend)
        {
            WhiteAround.Remove(picture.GetPixelSpan(), picture.Width);
        }
    }

    private static CleanPicture Encode(SKBitmap picture, PictureLimits limits)
    {
        using var pixels = picture.PeekPixels();
        foreach (var quality in limits.Qualities)
        {
            using var encoded = pixels.Encode(new SKWebpEncoderOptions(SKWebpEncoderCompression.Lossy, quality));
            if (encoded is not null && encoded.Size <= limits.Bytes)
            {
                return new CleanPicture(encoded.ToArray());
            }
        }

        return new CleanPicture(null, TooDetailed);
    }
}
