using System.Text;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Media.Pictures;
using DreamyLearn.Api.Tests.Security;
using SkiaSharp;

namespace DreamyLearn.Api.Tests.Media.Pictures;

public sealed class PictureCleanerTests : IDisposable
{
    private readonly PictureCleaner _cleaner = new();

    public void Dispose() => _cleaner.Dispose();

    [Theory]
    [InlineData(SKEncodedImageFormat.Png)]
    [InlineData(SKEncodedImageFormat.Jpeg)]
    [InlineData(SKEncodedImageFormat.Webp)]
    public async Task EveryKindBecomesWebP(SKEncodedImageFormat format)
    {
        var cleaned = await CleanAsync(PictureSamples.Figure(format), PictureUse.Lesson);

        Assert.Equal("image/webp", MediaSniffer.Detect(cleaned)?.ContentType);
        using var picture = PictureSamples.Open(cleaned);
        Assert.Equal((200, 200), (picture.Width, picture.Height));
    }

    [Theory]
    [InlineData(PictureUse.Lesson, 512)]
    [InlineData(PictureUse.Background, 1600)]
    [InlineData(PictureUse.Friend, 512)]
    [InlineData(PictureUse.Coloring, 1400)]
    public async Task ALargePictureGetsTheSizeOfItsUse(PictureUse use, int side)
    {
        var cleaned = await CleanAsync(PictureSamples.Figure(side: 2000), use);

        using var picture = PictureSamples.Open(cleaned);
        Assert.Equal((side, side), (picture.Width, picture.Height));
        Assert.InRange(cleaned.Length, 1, PictureLimits.Of(use).Bytes);
    }

    [Fact]
    public async Task ThePaperAroundAFriendAndBetweenLinesBecomesClear()
    {
        using var friend = PictureSamples.Open(await CleanAsync(PictureSamples.Figure(), PictureUse.Friend));
        using var lines = PictureSamples.Open(await CleanAsync(PictureSamples.Figure(), PictureUse.Coloring));

        Assert.Equal((0, 255, 255), (friend.GetPixel(5, 5).Alpha, friend.GetPixel(70, 70).Alpha, friend.GetPixel(100, 100).Alpha));
        Assert.Equal((0, 0), (lines.GetPixel(5, 5).Alpha, lines.GetPixel(700, 700).Alpha));
        Assert.Equal(255, lines.GetPixel(500, 500).Alpha);
    }

    [Fact]
    [Trait(Attack.Number, "E7")]
    public async Task APhotoIsTurnedAndForgetsWhereItWasTaken()
    {
        var photo = PictureSamples.PhonePhoto();
        Assert.Contains(PictureSamples.HiddenPlace, Encoding.Latin1.GetString(photo), StringComparison.Ordinal);

        var cleaned = await CleanAsync(photo, PictureUse.Lesson);

        Assert.DoesNotContain("GPS", Encoding.Latin1.GetString(cleaned), StringComparison.Ordinal);
        Assert.DoesNotContain("EXIF", Encoding.Latin1.GetString(cleaned), StringComparison.OrdinalIgnoreCase);
        using var picture = PictureSamples.Open(cleaned);
        Assert.Equal((100, 200), (picture.Width, picture.Height));
        Assert.True(picture.GetPixel(50, 50) is { Red: > 200, Blue: < 60 });
        Assert.True(picture.GetPixel(50, 150) is { Red: < 60, Blue: > 200 });
    }

    [Fact]
    [Trait(Attack.Number, "E7")]
    public async Task ASmallFileThatUnpacksToAGiantPictureIsNotUnpacked()
    {
        var giant = PictureSamples.Blank(PictureCleaner.MaxSide + 1, PictureCleaner.MaxSide + 1);
        Assert.InRange(giant.Length, 1, 100 * 1024);

        Assert.Equal(PictureCleaner.TooManyPoints, await ProblemAsync(giant));
        Assert.Null((await _cleaner.CleanAsync(PictureSamples.Blank(PictureCleaner.MaxSide, 10), PictureUse.Lesson, Token)).Error);
    }

    // Complete and correct, so only the list of kinds refuses it.
    [Fact]
    [Trait(Attack.Number, "E7")]
    public async Task ACompletePictureOfAnotherKindIsRefused()
    {
        var gif = Convert.FromBase64String("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
        using var opened = PictureSamples.Open(gif);
        Assert.Equal(1, opened.Width);

        Assert.Equal(PictureCleaner.UnsupportedMedia, await ProblemAsync(gif));
    }

    [Fact]
    public async Task WhatIsNoCompletePictureIsRefused()
    {
        var figure = PictureSamples.Figure();

        Assert.Equal(PictureCleaner.UnsupportedMedia, await ProblemAsync("<svg xmlns=\"http://www.w3.org/2000/svg\"/>"u8.ToArray()));
        Assert.Equal(PictureCleaner.UnsupportedMedia, await ProblemAsync("GIF89a and more"u8.ToArray()));
        Assert.Equal(PictureCleaner.UnsupportedMedia, await ProblemAsync([]));
        Assert.Equal(PictureCleaner.UnsupportedMedia, await ProblemAsync(figure[..(figure.Length / 2)]));
        Assert.Equal(PictureCleaner.UnsupportedMedia, await ProblemAsync([.. figure[..8], .. new byte[200]]));
        Assert.Equal(PictureCleaner.TooDetailed, await ProblemAsync(PictureSamples.Noise(512)));
    }

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    private async Task<byte[]> CleanAsync(byte[] file, PictureUse use)
    {
        var (content, error) = await _cleaner.CleanAsync(file, use, Token);
        Assert.Null(error);
        return content!;
    }

    private async Task<string?> ProblemAsync(byte[] file) => (await _cleaner.CleanAsync(file, PictureUse.Friend, Token)).Error;
}
