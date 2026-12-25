using System.Buffers.Binary;
using System.Text;
using SkiaSharp;

namespace DreamyLearn.Api.Tests.Media.Pictures;

/// <summary>Small pictures drawn for a test.</summary>
public static class PictureSamples
{
    public const string HiddenPlace = "GPS 10.7769 N 106.7009 E";

    private const int TurnQuarterRight = 6;

    /// <summary>A dark square with a white middle on white paper.</summary>
    public static byte[] Figure(SKEncodedImageFormat format = SKEncodedImageFormat.Png, int side = 200) => Encode(side, side, format, canvas =>
    {
        canvas.Clear(SKColors.White);
        Fill(canvas, SKRect.Create(side * 0.25f, side * 0.25f, side * 0.5f, side * 0.5f), new SKColor(30, 60, 90));
        Fill(canvas, SKRect.Create(side * 0.45f, side * 0.45f, side * 0.1f, side * 0.1f), SKColors.White);
    });

    /// <summary>Few bytes, but many points when it is unpacked.</summary>
    public static byte[] Blank(int width, int height)
    {
        using var bitmap = new SKBitmap(width, height, SKColorType.Gray8, SKAlphaType.Opaque);
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(SKEncodedImageFormat.Png, 100);
        return data.ToArray();
    }

    /// <summary>A phone photo: red above blue when it is held upright, with a note to turn it and the place where it was taken.</summary>
    public static byte[] PhonePhoto()
    {
        var stored = Encode(200, 100, SKEncodedImageFormat.Jpeg, canvas =>
        {
            canvas.Clear(SKColors.Red);
            Fill(canvas, SKRect.Create(100, 0, 100, 100), SKColors.Blue);
        });
        var note = CameraNote();
        return [.. stored[..2], .. note, .. stored[2..]];
    }

    public static byte[] Noise(int side)
    {
        var random = new Random(1);
        using var bitmap = new SKBitmap(side, side, SKColorType.Rgba8888, SKAlphaType.Opaque);
        random.NextBytes(bitmap.GetPixelSpan());
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(SKEncodedImageFormat.Jpeg, 60);
        return data.ToArray();
    }

    public static SKBitmap Open(byte[] file) =>
        SKBitmap.Decode(file, SKBitmap.DecodeBounds(file).WithColorType(SKColorType.Rgba8888).WithAlphaType(SKAlphaType.Unpremul));

    private static byte[] Encode(int width, int height, SKEncodedImageFormat format, Action<SKCanvas> draw)
    {
        using var bitmap = new SKBitmap(width, height, SKColorType.Rgba8888, SKAlphaType.Premul);
        using (var canvas = new SKCanvas(bitmap))
        {
            draw(canvas);
        }

        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(format, 95);
        return data.ToArray();
    }

    private static void Fill(SKCanvas canvas, SKRect place, SKColor color)
    {
        using var paint = new SKPaint();
        paint.Color = color;
        canvas.DrawRect(place, paint);
    }

    // The part of a JPG where cameras write: the turn of the picture and a text.
    private static byte[] CameraNote()
    {
        var text = Encoding.ASCII.GetBytes(HiddenPlace + "\0");
        const int entriesEnd = 8 + 2 + (2 * 12) + 4;
        var table = new byte[entriesEnd + text.Length];
        "MM\0*"u8.CopyTo(table);
        BinaryPrimitives.WriteUInt32BigEndian(table.AsSpan(4), 8);
        BinaryPrimitives.WriteUInt16BigEndian(table.AsSpan(8), 2);
        Entry(10, tag: 0x010E, type: 2, count: (uint)text.Length, value: entriesEnd);
        Entry(22, tag: 0x0112, type: 3, count: 1, value: TurnQuarterRight << 16);
        text.CopyTo(table, entriesEnd);

        byte[] head = [.. "Exif\0\0"u8, .. table];
        var length = new byte[2];
        BinaryPrimitives.WriteUInt16BigEndian(length, (ushort)(head.Length + 2));
        return [0xFF, 0xE1, .. length, .. head];

        void Entry(int at, ushort tag, ushort type, uint count, uint value)
        {
            BinaryPrimitives.WriteUInt16BigEndian(table.AsSpan(at), tag);
            BinaryPrimitives.WriteUInt16BigEndian(table.AsSpan(at + 2), type);
            BinaryPrimitives.WriteUInt32BigEndian(table.AsSpan(at + 4), count);
            BinaryPrimitives.WriteUInt32BigEndian(table.AsSpan(at + 8), value);
        }
    }
}
