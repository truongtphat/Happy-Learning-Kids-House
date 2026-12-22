using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DreamyLearn.Api.Tests.Hardening;

public sealed class RateLimitingTests
{
    [Fact]
    public void PinKeyCombinesParentAndChild()
    {
        var parentId = Guid.NewGuid();
        var childId = Guid.NewGuid();

        Assert.Equal($"{parentId}:{childId}", RateLimiting.PinKey(parentId, childId));
    }

    [Fact]
    public async Task LoginIsLimitedAfterTenRequests()
    {
        // A fresh factory keeps this test's limiter state separate from the other tests.
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder => builder.UseEnvironment("Development"));
        using var client = factory.CreateClient();
        var invalidLogin = new { email = string.Empty, password = string.Empty };

        for (var attempt = 0; attempt < 10; attempt++)
        {
            using var allowed = await client.PostAsJsonAsync("/auth/login", invalidLogin, TestContext.Current.CancellationToken);
            Assert.NotEqual(HttpStatusCode.TooManyRequests, allowed.StatusCode);
        }

        using var limited = await client.PostAsJsonAsync("/auth/login", invalidLogin, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.True(limited.Headers.Contains("Retry-After"));
    }

    [Fact]
    public async Task MetricsAreLimitedAfterTenRequests()
    {
        using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder => builder.UseEnvironment("Development"));
        using var client = factory.CreateClient();
        var emptyMetrics = new { counters = Array.Empty<object>() };

        for (var attempt = 0; attempt < 10; attempt++)
        {
            using var allowed = await client.PostAsJsonAsync("/metrics", emptyMetrics, TestContext.Current.CancellationToken);
            Assert.Equal(HttpStatusCode.BadRequest, allowed.StatusCode);
        }

        using var limited = await client.PostAsJsonAsync("/metrics", emptyMetrics, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }
}
