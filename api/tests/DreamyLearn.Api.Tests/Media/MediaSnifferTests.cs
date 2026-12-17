using System.Text;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;

namespace DreamyLearn.Api.Tests.Media;

public sealed class MediaSnifferTests
{
    public static TheoryData<byte[], MediaKind, string> AcceptedHeaders => new()
    {
        { [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D], MediaKind.Image, "png" },
        { [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46], MediaKind.Image, "jpg" },
        { Encoding.ASCII.GetBytes("RIFF\0\0\0\0WEBPVP8 "), MediaKind.Image, "webp" },
        { Encoding.ASCII.GetBytes("OggS\0\x02\0\0\0\0\0\0\0\0"), MediaKind.Audio, "ogg" },
        { Encoding.ASCII.GetBytes("ID3\x03\0\0\0\0\0\0\0\0\0"), MediaKind.Audio, "mp3" },
        { [0xFF, 0xFB, 0x90, 0x64, 0x00, 0x00, 0x00, 0x00], MediaKind.Audio, "mp3" },
        { [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x4D, 0x34, 0x41, 0x20], MediaKind.Audio, "m4a" },
    };

    [Theory]
    [MemberData(nameof(AcceptedHeaders))]
    public void DetectsAcceptedFormatsFromHeaderBytes(byte[] header, MediaKind kind, string extension)
    {
        var sniffed = MediaSniffer.Detect(header);

        Assert.NotNull(sniffed);
        Assert.Equal(kind, sniffed.Kind);
        Assert.Equal(extension, sniffed.Extension);
    }

    [Fact]
    public void RefusesHtmlEvenWhenTheNameSaysPng()
    {
        var sniffed = MediaSniffer.Detect(MediaTestFiles.Html());

        Assert.Null(sniffed);
    }

    [Fact]
    public void RefusesEmptyInput()
    {
        Assert.Null(MediaSniffer.Detect(ReadOnlySpan<byte>.Empty));
    }

    [Fact]
    public void RefusesTruncatedPngSignature()
    {
        Assert.Null(MediaSniffer.Detect(new byte[] { 0x89, 0x50, 0x4E, 0x47 }));
    }
}
