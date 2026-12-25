using System.Buffers.Text;
using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.AiAccess;

public static class GuestKeyRules
{
    // Lets secret scanners recognise a key that was put somewhere by mistake.
    public const string Prefix = "dlk_";

    private const int RandomBytes = 32;
    private static readonly int _length = Prefix.Length + Base64Url.GetEncodedLength(RandomBytes);
    private static readonly int[] _days = [7, 30, 90];

    public static string Create() => Prefix + Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(RandomBytes));

    // Null when it cannot be one of our keys, so the database is not asked.
    public static string? HashOf(string? presented) =>
        presented?.Length == _length && presented.StartsWith(Prefix, StringComparison.Ordinal)
            ? Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(presented)))
            : null;

    public static bool IsValidDuration(int days) => _days.Contains(days);

    public static bool IsUsable(GuestKey key, DateTimeOffset now) => key.EndedAt is null && now < key.ExpiresAt;
}
