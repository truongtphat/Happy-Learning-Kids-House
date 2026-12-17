using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;

namespace DreamyLearn.Api.Tests.Voices;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class VoiceAuthorizationTests(PostgresApiFactory factory)
{
    private const string VoicesPath = "/staff/voices";

    [Theory]
    [InlineData(StaffRole.Author)]
    [InlineData(StaffRole.Reviewer)]
    public async Task NonAdminStaffCanListVoices(StaffRole role)
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, role);
        using var client = await StaffTestAccounts.SignInAsync(factory, staff);

        using var response = await client.GetAsync(VoicesPath, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [InlineData(StaffRole.Author)]
    [InlineData(StaffRole.Reviewer)]
    public async Task NonAdminStaffCannotCreateVoice(StaffRole role)
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, role);
        using var client = await StaffTestAccounts.SignInAsync(factory, staff);

        using var response = await client.PostAsJsonAsync(VoicesPath, new { name = "Denied", locale = "en", kind = "human" }, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task ReviewerCannotDeleteVoice()
    {
        var reviewer = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        using var client = await StaffTestAccounts.SignInAsync(factory, reviewer);

        using var response = await client.DeleteAsync($"{VoicesPath}/{Guid.NewGuid()}", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AnonymousListIsUnauthorized()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await client.GetAsync(VoicesPath, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ParentTokenCannotListVoices()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await parent.GetAsync(VoicesPath, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }
}
