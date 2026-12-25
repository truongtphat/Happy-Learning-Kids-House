using System.Security.Cryptography;
using DreamyLearn.Api.Features.AiSignIn;
using Microsoft.Extensions.Configuration;

namespace DreamyLearn.Api.Tests.AiSignIn;

public sealed class AiSignInOptionsTests
{
    [Theory]
    [InlineData("")]
    [InlineData("http://api.example.com")]
    [InlineData("http://localhost:5080")]
    [InlineData("https://api.example.com/path")]
    [InlineData("https://person@api.example.com")]
    public void OnlineOurAddressMustBeAnHttpsOrigin(string origin) =>
        Assert.Throws<InvalidOperationException>(() => Read(origin, isDevelopment: false));

    [Fact]
    public void AddressesAreWrittenTheSameWay()
    {
        var options = Read("https://api.example.com/", isDevelopment: false);

        Assert.Equal("https://api.example.com/", options.Issuer.AbsoluteUri);
        Assert.Equal("https://api.example.com/mcp", options.McpAddress);
    }

    [Fact]
    public void OnlineMissingKeysStopTheStart()
    {
        var options = Read("https://api.example.com", isDevelopment: false);

        Assert.Throws<InvalidOperationException>(options.ReadSigningKey);
        Assert.Throws<InvalidOperationException>(options.ReadEncryptionKey);
    }

    [Fact]
    public void KeysFromTheSettingsAreRead()
    {
        using var key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
        var options = new AiSignInOptions
        {
            SigningKey = Convert.ToBase64String(key.ExportPkcs8PrivateKey()),
            EncryptionKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)),
        };

        Assert.Equal(256, options.ReadSigningKey().KeySize);
        Assert.Equal(256, options.ReadEncryptionKey().KeySize);
    }

    private static AiSignInOptions Read(string origin, bool isDevelopment) => AiSignInOptions.Read(
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["AiSignIn:PublicOrigin"] = origin,
            ["AiSignIn:StudioOrigin"] = "https://studio.example.com",
        }).Build(),
        isDevelopment);
}
