using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Drafting;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Drafting;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class DraftingEndpointTests(PostgresApiFactory factory)
{
    private const string DraftPath = "/staff/lessons/draft";

    private sealed record DraftingBody(JsonElement Content, string Note);

    [Fact]
    public async Task DefaultDrafterAnswers503()
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(factory, author);

        using var response = await authorClient.PostAsJsonAsync(DraftPath, DraftingTestData.Request(), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Contains("drafting_not_configured", await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task FakeDrafterAnswers200WithContentAndNote()
    {
        var drafter = new FakeLessonDrafter();
        using var drafting = WithDrafter(drafter);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(drafting, author);

        using var response = await authorClient.PostAsJsonAsync(DraftPath, DraftingTestData.Request(), TestContext.Current.CancellationToken);
        var body = await ApiTestClient.ReadAsync<DraftingBody>(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(1, body.Content.GetProperty("schemaVersion").GetInt32());
        Assert.Equal(DraftingEndpoints.DraftNote, body.Note);
    }

    [Fact]
    public async Task ReviewerCannotDraft()
    {
        var reviewer = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        using var reviewerClient = await StaffTestAccounts.SignInAsync(factory, reviewer);

        using var response = await reviewerClient.PostAsJsonAsync(DraftPath, DraftingTestData.Request(), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AnonymousCallerIsRejected()
    {
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await anonymous.PostAsJsonAsync(DraftPath, DraftingTestData.Request(), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task UnknownActivityTypeIsRejected()
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(factory, author);
        var request = DraftingTestData.Request() with { ActivityTypes = ["essay"] };

        using var response = await authorClient.PostAsJsonAsync(DraftPath, request, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("invalid_activity_type", await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task EleventhDraftInAnHourIsRateLimited()
    {
        var drafter = new FakeLessonDrafter();
        using var drafting = WithDrafter(drafter);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(drafting, author);
        var cancellationToken = TestContext.Current.CancellationToken;

        for (var attempt = 0; attempt < 10; attempt++)
        {
            using var allowed = await authorClient.PostAsJsonAsync(DraftPath, DraftingTestData.Request(), cancellationToken);
            Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
        }

        using var limited = await authorClient.PostAsJsonAsync(DraftPath, DraftingTestData.Request(), cancellationToken);

        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
        Assert.Equal(10, drafter.Calls);
    }

    private WebApplicationFactory<Program> WithDrafter(FakeLessonDrafter drafter) =>
        factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.AddSingleton<ILessonDrafter>(drafter)));
}
