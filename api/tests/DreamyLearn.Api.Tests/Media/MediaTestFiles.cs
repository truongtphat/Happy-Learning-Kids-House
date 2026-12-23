using System.Text;

namespace DreamyLearn.Api.Tests.Media;

public static class MediaTestFiles
{
    public static byte[] Png(int totalLength = 64) =>
        WithHeader([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52], totalLength);

    public static byte[] Ogg(int totalLength = 64) => WithHeader(Encoding.ASCII.GetBytes("OggS"), totalLength);

    public static byte[] Html() => Encoding.UTF8.GetBytes("<html><script>alert(1)</script></html>");

    public static MultipartFormDataContent Upload(string kind, byte[] bytes, string fileName = "upload.bin", string? locale = null, string? name = null)
    {
        var form = new MultipartFormDataContent
        {
            { new StringContent(kind), "kind" },
            { new ByteArrayContent(bytes), "file", fileName },
        };
        if (locale is not null)
        {
            form.Add(new StringContent(locale), "locale");
        }

        if (name is not null)
        {
            form.Add(new StringContent(name), "name");
        }

        return form;
    }

    private static byte[] WithHeader(byte[] header, int totalLength)
    {
        var bytes = new byte[totalLength];
        header.CopyTo(bytes, 0);
        return bytes;
    }
}
