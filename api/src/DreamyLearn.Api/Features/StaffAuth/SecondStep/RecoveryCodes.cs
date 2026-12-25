using System.Security.Cryptography;
using System.Text;

namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

public static class RecoveryCodes
{
    public const int Count = 8;

    private const int Length = 16;
    private const int GroupLength = 4;
    // No 0/O, 1/I/L: the codes may be written on paper.
    private const string Alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

    // "ABCD-EFGH-JKMN-PQRS"
    public static string Create() =>
        string.Join('-', RandomNumberGenerator.GetString(Alphabet, Length).Chunk(GroupLength).Select(group => new string(group)));

    // Null when it cannot be a recovery code. The codes are random and long, so a fast hash is enough.
    public static string? HashOf(string? typed)
    {
        var code = typed is { Length: <= Length * 2 }
            ? new string([.. typed.Where(char.IsAsciiLetterOrDigit)]).ToUpperInvariant()
            : string.Empty;
        return code.Length == Length ? Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(code))) : null;
    }
}
