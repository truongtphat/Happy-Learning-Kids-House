using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Features.Auth;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AuthFlowTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task RegisterThenLoginReturnsATokenAndRefreshCookie()
    {
        var email = ApiTestClient.NewEmail();
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);

        using var register = await client.PostAsJsonAsync("/auth/register", ApiTestClient.RegisterBody(email), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, register.StatusCode);

        using var login = await client.PostAsJsonAsync("/auth/login", new { email, password = ApiTestClient.Password }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);

        var session = await ApiTestClient.ReadAsync<AuthResponse>(login);
        Assert.False(string.IsNullOrEmpty(session.AccessToken));

        var cookie = ApiTestClient.RefreshSetCookieHeader(login)?.ToLowerInvariant();
        Assert.NotNull(cookie);
        Assert.Contains("httponly", cookie);
        Assert.Contains("secure", cookie);
        Assert.Contains("samesite=strict", cookie);
    }

    [Fact]
    public async Task DuplicateEmailIsRejectedCaseInsensitively()
    {
        var email = ApiTestClient.NewEmail();
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var first = await client.PostAsJsonAsync("/auth/register", ApiTestClient.RegisterBody(email), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        using var second = await client.PostAsJsonAsync(
            "/auth/register",
            ApiTestClient.RegisterBody(email.ToUpperInvariant()),
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
        Assert.Equal(["email_taken"], await ApiTestClient.ErrorCodesAsync(second));
    }

    [Fact]
    public async Task RefreshRotatesAndReuseRevokesTheFamily()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var register = await client.PostAsJsonAsync(
            "/auth/register",
            ApiTestClient.RegisterBody(ApiTestClient.NewEmail()),
            TestContext.Current.CancellationToken);
        var originalToken = ApiTestClient.RefreshTokenFrom(register);

        using var refreshed = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", originalToken);
        Assert.Equal(HttpStatusCode.OK, refreshed.StatusCode);
        var rotatedToken = ApiTestClient.RefreshTokenFrom(refreshed);
        Assert.NotEqual(originalToken, rotatedToken);

        using var replayed = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", originalToken);
        Assert.Equal(HttpStatusCode.Unauthorized, replayed.StatusCode);

        using var rotatedAfterReuse = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", rotatedToken);
        Assert.Equal(HttpStatusCode.Unauthorized, rotatedAfterReuse.StatusCode);
    }

    [Fact]
    public async Task LogoutRevokesTheRefreshToken()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var register = await client.PostAsJsonAsync(
            "/auth/register",
            ApiTestClient.RegisterBody(ApiTestClient.NewEmail()),
            TestContext.Current.CancellationToken);
        var refreshToken = ApiTestClient.RefreshTokenFrom(register);

        using var logout = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/logout", refreshToken);
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        using var refresh = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", refreshToken);
        Assert.Equal(HttpStatusCode.Unauthorized, refresh.StatusCode);
    }

    [Fact]
    public async Task WrongPasswordAndUnknownEmailLookTheSame()
    {
        var email = ApiTestClient.NewEmail();
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var register = await client.PostAsJsonAsync("/auth/register", ApiTestClient.RegisterBody(email), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, register.StatusCode);

        using var wrongPassword = await client.PostAsJsonAsync(
            "/auth/login",
            new { email, password = "wrong-horse-battery" },
            TestContext.Current.CancellationToken);
        using var unknownEmail = await client.PostAsJsonAsync(
            "/auth/login",
            new { email = ApiTestClient.NewEmail(), password = ApiTestClient.Password },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, wrongPassword.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, unknownEmail.StatusCode);
        Assert.Equal(await ApiTestClient.ErrorCodesAsync(wrongPassword), await ApiTestClient.ErrorCodesAsync(unknownEmail));
    }
}
