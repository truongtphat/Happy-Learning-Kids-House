using System.Net;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Tests.Integration;

namespace DreamyLearn.Api.Tests.StaffAuth;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class StaffAuthFlowTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task LoginIssuesAStaffAccessTokenAndStaffCookie()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);

        using var response = await StaffTestAccounts.LoginAsync(client, staff.Email, StaffTestAccounts.Password);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var setCookie = string.Join(";", response.Headers.GetValues("Set-Cookie"));
        Assert.Contains("dl_staff_refresh=", setCookie);
        Assert.Contains("path=/staff", setCookie, StringComparison.OrdinalIgnoreCase);
        var session = await ApiTestClient.ReadAsync<AuthResponse>(response);
        Assert.False(string.IsNullOrEmpty(session.AccessToken));
    }

    [Fact]
    public async Task WrongPasswordAndUnknownEmailGiveTheSameUnauthorizedBody()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);

        using var wrongPassword = await StaffTestAccounts.LoginAsync(client, staff.Email, "not-the-password");
        using var unknownEmail = await StaffTestAccounts.LoginAsync(client, ApiTestClient.NewEmail(), StaffTestAccounts.Password);

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);
        Assert.Equal(await ApiTestClient.ErrorCodesAsync(wrongPassword), await ApiTestClient.ErrorCodesAsync(unknownEmail));
    }

    [Fact]
    public async Task RefreshRotatesTheTokenAndReuseRevokesTheFamily()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var login = await StaffTestAccounts.LoginAsync(client, staff.Email, StaffTestAccounts.Password);
        var firstToken = StaffTestAccounts.StaffRefreshTokenFrom(login);

        using var rotated = await StaffTestAccounts.PostWithStaffRefreshCookieAsync(client, "/staff/refresh", firstToken);
        Assert.Equal(HttpStatusCode.OK, rotated.StatusCode);
        var secondToken = StaffTestAccounts.StaffRefreshTokenFrom(rotated);

        using var reused = await StaffTestAccounts.PostWithStaffRefreshCookieAsync(client, "/staff/refresh", firstToken);
        using var familyRevoked = await StaffTestAccounts.PostWithStaffRefreshCookieAsync(client, "/staff/refresh", secondToken);

        Assert.Equal(HttpStatusCode.Unauthorized, reused.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, familyRevoked.StatusCode);
    }

    [Fact]
    public async Task LogoutRevokesTheStaffRefreshToken()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var login = await StaffTestAccounts.LoginAsync(client, staff.Email, StaffTestAccounts.Password);
        var token = StaffTestAccounts.StaffRefreshTokenFrom(login);

        using var logout = await StaffTestAccounts.PostWithStaffRefreshCookieAsync(client, "/staff/logout", token);
        using var refresh = await StaffTestAccounts.PostWithStaffRefreshCookieAsync(client, "/staff/refresh", token);

        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.StatusCode);
    }

    [Fact]
    public async Task MeReturnsTheStaffIdAndRole()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, staff);

        using var response = await client.GetAsync("/staff/me", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var me = await ApiTestClient.ReadAsync<StaffMeResponse>(response);
        Assert.Equal(staff.Id, me.Id);
        Assert.Equal("author", me.Role);
    }
}
