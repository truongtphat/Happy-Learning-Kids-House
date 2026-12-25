using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Features.AiSignIn;

namespace DreamyLearn.Api.Features.Media.Uploads;

/// <summary>The address is the permission, because the program that sends the file knows nothing about the connection.</summary>
public static class UploadAddress
{
    public const string Folder = AiSignInOptions.McpPath + "/uploads";

    public static readonly TimeSpan ValidFor = TimeSpan.FromMinutes(10);

    private const int RandomBytes = 32;
    private static readonly int _length = Base64Url.GetEncodedLength(RandomBytes);

    public static string CreateSecret() => Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(RandomBytes));

    // Null when it cannot be one of ours, so the database is not asked.
    public static string? HashOf(string presented) =>
        presented.Length == _length ? Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(presented))) : null;
}
