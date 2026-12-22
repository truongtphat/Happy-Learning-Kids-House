using System.Globalization;
using System.Security.Cryptography;
using System.Text;

namespace DreamyLearn.Api.Features.Access;

// The child's device checks the PIN offline with Web Crypto, so the hash uses a format the browser can compute.
public static class GrownUpPin
{
    public const int Length = 6;
    public const string Scheme = "pbkdf2-sha256";

    private const int Iterations = 600_000;
    private const int SaltBytes = 16;
    private const int HashBytes = 32;

    public static bool IsValid(string? pin) =>
        pin is { Length: Length } && pin.All(char.IsAsciiDigit) && pin.Distinct().Count() > 1;

    public static string Hash(string pin)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltBytes);
        var hash = Rfc2898DeriveBytes.Pbkdf2(Encoding.UTF8.GetBytes(pin), salt, Iterations, HashAlgorithmName.SHA256, HashBytes);
        return string.Join('$', Scheme, Iterations.ToString(CultureInfo.InvariantCulture), Convert.ToBase64String(salt), Convert.ToBase64String(hash));
    }
}
