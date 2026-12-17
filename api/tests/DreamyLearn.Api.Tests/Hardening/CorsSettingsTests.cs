using DreamyLearn.Api.Features.Hardening;

namespace DreamyLearn.Api.Tests.Hardening;

public sealed class CorsSettingsTests
{
    private static readonly string[] _validOrigins = ["https://kids.example.com", "http://localhost:5173"];

    [Fact]
    public void AcceptsHttpsOriginsAndLocalhostInDevelopment()
    {
        var origins = CorsSettings.ResolveOrigins(_validOrigins, isDevelopment: true);

        Assert.Equal(_validOrigins, origins);
    }

    [Theory]
    [InlineData("*")]
    [InlineData("http://example.com")]
    [InlineData("not a url")]
    public void RejectsWildcardsAndPlainHttpOrigins(string origin)
    {
        var origins = new[] { origin };

        Assert.Throws<InvalidOperationException>(() => CorsSettings.ResolveOrigins(origins, isDevelopment: true));
    }

    [Fact]
    public void NoOriginsOutsideDevelopmentMeansNoPolicy()
    {
        Assert.Empty(CorsSettings.ResolveOrigins(null, isDevelopment: false));
    }
}
