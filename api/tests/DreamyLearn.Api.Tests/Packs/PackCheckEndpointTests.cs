using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Packs;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DreamyLearn.Api.Tests.Packs;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class PackCheckEndpointTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task DryRunReportsMissingMediaAndWritesNothing()
    {
        using var root = new TempMediaRoot();
        using var rooted = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        var (lesson, version) = await PackTestData.SeedVersionAsync(factory, PackTestData.ContentWithImage("missing-check.webp"));
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(rooted, author);

        using var response = await client.GetAsync($"/staff/lessons/{lesson.Id}/versions/1/pack-check", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var check = await ApiTestClient.ReadAsync<PackCheckResponse>(response);
        Assert.False(check.Ok);
        Assert.Equal(["missing-check.webp"], check.MissingMedia);
        Assert.False(Directory.Exists(Path.Combine(root.Path, "packs")));
        var stored = await PackTestData.ReloadVersionAsync(factory, version.Id);
        Assert.Null(stored.PackUrl);
    }

    [Fact]
    public async Task AnonymousCallIsUnauthorized()
    {
        var (lesson, _) = await PackTestData.SeedVersionAsync(factory, "{}");
        using var client = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await client.GetAsync($"/staff/lessons/{lesson.Id}/versions/1/pack-check", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
