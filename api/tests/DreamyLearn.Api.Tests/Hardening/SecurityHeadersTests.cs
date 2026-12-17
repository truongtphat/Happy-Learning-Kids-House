using System.Net;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DreamyLearn.Api.Tests.Hardening;

public sealed class SecurityHeadersTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task HealthResponseCarriesTheSecurityHeaders()
    {
        using var developmentFactory = factory.WithWebHostBuilder(builder => builder.UseEnvironment("Development"));
        using var client = developmentFactory.CreateClient();

        using var response = await client.GetAsync("/health", TestContext.Current.CancellationToken);

        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("no-referrer", response.Headers.GetValues("Referrer-Policy").Single());
        Assert.Contains("frame-ancestors 'none'", response.Headers.GetValues("Content-Security-Policy").Single());
        Assert.False(response.Headers.Contains("Server"));
    }

    [Fact]
    public void HstsIsOnlySetOutsideDevelopment()
    {
        Assert.False(SecurityHeaders.Build(isDevelopment: true).ContainsKey("Strict-Transport-Security"));
        Assert.True(SecurityHeaders.Build(isDevelopment: false).ContainsKey("Strict-Transport-Security"));
    }
}
