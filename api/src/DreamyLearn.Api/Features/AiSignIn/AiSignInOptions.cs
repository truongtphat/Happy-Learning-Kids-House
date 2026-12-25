using System.Security.Cryptography;
using Microsoft.IdentityModel.Tokens;

namespace DreamyLearn.Api.Features.AiSignIn;

public sealed class AiSignInOptions
{
    public const string SectionName = "AiSignIn";
    public const string McpPath = "/mcp";

    public static bool IsForAiTools(PathString path) => path.StartsWithSegments(McpPath, StringComparison.OrdinalIgnoreCase);

    private const int EncryptionKeyBytes = 32;

    // Our own addresses come from here and never from the Host header, which a caller can write.
    public string PublicOrigin { get; set; } = string.Empty;
    public string StudioOrigin { get; set; } = string.Empty;
    // ECDSA P-256 private key, PKCS#8 as base64.
    public string SigningKey { get; set; } = string.Empty;
    // 32 random bytes as base64.
    public string EncryptionKey { get; set; } = string.Empty;

    // With the final slash, everywhere the same: tools compare it letter by letter.
    public Uri Issuer => new(PublicOrigin + "/");

    public string McpAddress => PublicOrigin + McpPath;

    public static AiSignInOptions Read(IConfiguration configuration, bool isDevelopment)
    {
        var options = configuration.GetSection(SectionName).Get<AiSignInOptions>() ?? new AiSignInOptions();
        if (isDevelopment)
        {
            options.PublicOrigin = OrElse(options.PublicOrigin, "http://localhost:5080");
            options.StudioOrigin = OrElse(options.StudioOrigin, "http://localhost:5174");
            // Development only: connections end when the process restarts.
            options.SigningKey = OrElse(options.SigningKey, NewSigningKey());
            options.EncryptionKey = OrElse(options.EncryptionKey, Convert.ToBase64String(RandomNumberGenerator.GetBytes(EncryptionKeyBytes)));
        }

        options.PublicOrigin = Origin(options.PublicOrigin, nameof(PublicOrigin), isDevelopment);
        options.StudioOrigin = Origin(options.StudioOrigin, nameof(StudioOrigin), isDevelopment);
        return options;
    }

    public SecurityKey ReadSigningKey()
    {
        var key = ECDsa.Create();
        try
        {
            key.ImportPkcs8PrivateKey(Convert.FromBase64String(SigningKey), out _);
        }
        catch (Exception exception) when (exception is FormatException or CryptographicException)
        {
            throw new InvalidOperationException($"{SectionName}:{nameof(SigningKey)} must be an ECDSA P-256 private key, PKCS#8 as base64.", exception);
        }

        return new ECDsaSecurityKey(key);
    }

    public SecurityKey ReadEncryptionKey()
    {
        var key = new byte[EncryptionKeyBytes];
        return Convert.TryFromBase64String(EncryptionKey, key, out var written) && written == EncryptionKeyBytes
            ? new SymmetricSecurityKey(key)
            : throw new InvalidOperationException($"{SectionName}:{nameof(EncryptionKey)} must be {EncryptionKeyBytes} random bytes as base64.");
    }

    private static string NewSigningKey()
    {
        using var key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
        return Convert.ToBase64String(key.ExportPkcs8PrivateKey());
    }

    private static string OrElse(string value, string fallback) => string.IsNullOrEmpty(value) ? fallback : value;

    private static string Origin(string value, string name, bool isDevelopment) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri)
        && uri is { PathAndQuery: "/", UserInfo: "", Fragment: "" }
        && (uri.Scheme == Uri.UriSchemeHttps || (isDevelopment && uri.Scheme == Uri.UriSchemeHttp && uri.IsLoopback))
            ? uri.GetLeftPart(UriPartial.Authority)
            : throw new InvalidOperationException($"{SectionName}:{name} must be an https origin (or a local http one in development).");
}
