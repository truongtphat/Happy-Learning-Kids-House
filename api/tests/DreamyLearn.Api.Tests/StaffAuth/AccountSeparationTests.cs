using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;

namespace DreamyLearn.Api.Tests.StaffAuth;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AccountSeparationTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task AStaffTokenCannotReachParentEndpoints()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = await StaffTestAccounts.SignInAsync(factory, staff);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var listChildren = await client.GetAsync("/children", cancellationToken);
        using var sync = await client.PostAsJsonAsync("/sync", new { childId = Guid.NewGuid(), events = Array.Empty<object>() }, cancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, listChildren.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, sync.StatusCode);
    }

    [Fact]
    public async Task AParentTokenCannotReachStaffEndpoints()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await parent.GetAsync("/staff/me", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AnonymousCallsToStaffMeAreRejected()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await client.GetAsync("/staff/me", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task AStaffRefreshCookieDoesNotWorkOnParentRefresh()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        using var staffClient = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var login = await StaffTestAccounts.LoginAsync(staffClient, staff.Email, StaffTestAccounts.Password);
        var staffToken = StaffTestAccounts.StaffRefreshTokenFrom(login);

        using var response = await ApiTestClient.PostWithRefreshCookieAsync(staffClient, "/auth/refresh", staffToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task AParentRefreshCookieDoesNotWorkOnStaffRefresh()
    {
        using var parentClient = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var register = await parentClient.PostAsJsonAsync("/auth/register", ApiTestClient.RegisterBody(ApiTestClient.NewEmail()), TestContext.Current.CancellationToken);
        var parentToken = ApiTestClient.RefreshTokenFrom(register);

        using var response = await StaffTestAccounts.PostWithStaffRefreshCookieAsync(parentClient, "/staff/refresh", parentToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }
}
