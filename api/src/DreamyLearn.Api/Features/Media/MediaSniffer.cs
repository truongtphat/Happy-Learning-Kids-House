using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Media;

public sealed record SniffedMedia(MediaKind Kind, string Extension, string ContentType);

// Decides the type from the bytes only; the file name and the client's content type are never trusted.
public static class MediaSniffer
{
    public const int HeaderLength = 16;

    private static readonly SniffedMedia _png = new(MediaKind.Image, "png", "image/png");
    private static readonly SniffedMedia _jpeg = new(MediaKind.Image, "jpg", "image/jpeg");
    private static readonly SniffedMedia _webP = new(MediaKind.Image, "webp", "image/webp");
    private static readonly SniffedMedia _ogg = new(MediaKind.Audio, "ogg", "audio/ogg");
    private static readonly SniffedMedia _mp3 = new(MediaKind.Audio, "mp3", "audio/mpeg");
    private static readonly SniffedMedia _mp4Audio = new(MediaKind.Audio, "m4a", "audio/mp4");

    private static readonly SniffedMedia _opus = new(MediaKind.Audio, "opus", "audio/ogg");

    private static readonly SniffedMedia[] _storedTypes = [_png, _jpeg, _webP, _ogg, _mp3, _mp4Audio, _opus];

    // For files we stored ourselves: the extension was chosen from the bytes at upload.
    public static string? ContentTypeOf(MediaKind kind, string key)
    {
        var extension = Path.GetExtension(key).TrimStart('.');
        return _storedTypes.FirstOrDefault(type => type.Kind == kind && type.Extension == extension)?.ContentType;
    }

    public static SniffedMedia? Detect(ReadOnlySpan<byte> header)
    {
        if (HasAt(header, 0, [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))
        {
            return _png;
        }

        if (HasAt(header, 0, [0xFF, 0xD8, 0xFF]))
        {
            return _jpeg;
        }

        if (HasAt(header, 0, "RIFF"u8) && HasAt(header, 8, "WEBP"u8))
        {
            return _webP;
        }

        if (HasAt(header, 0, "OggS"u8))
        {
            return _ogg;
        }

        if (HasAt(header, 0, "ID3"u8) || IsMpegLayerIiiFrame(header))
        {
            return _mp3;
        }

        if (HasAt(header, 4, "ftyp"u8))
        {
            return _mp4Audio;
        }

        return null;
    }

    private static bool IsMpegLayerIiiFrame(ReadOnlySpan<byte> header) =>
        header.Length >= 2 && header[0] == 0xFF && (header[1] & 0xE0) == 0xE0 && (header[1] & 0x06) == 0x02;

    private static bool HasAt(ReadOnlySpan<byte> header, int offset, ReadOnlySpan<byte> expected) =>
        header.Length >= offset + expected.Length && header.Slice(offset, expected.Length).SequenceEqual(expected);
}
