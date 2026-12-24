using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class ExpiredSessionCleanupTests(PostgresApiFactory factory)
{
    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ExpiredTokensGoAndOthersStay()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        var expired = await RegisterAsync(client);
        var justExpired = await RegisterAsync(client);
        await ExpireAsync(expired, DateTimeOffset.UtcNow.AddDays(-2));
        await ExpireAsync(justExpired, DateTimeOffset.UtcNow.AddHours(-1));

        await CleanUpAsync();

        Assert.False(await ExistsAsync(expired));
        Assert.True(await ExistsAsync(justExpired));
    }

    [Fact]
    public async Task ACopiedTokenStillEndsTheSessionAfterACleanup()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        var used = await RegisterAsync(client);
        using var refreshed = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", used);
        var current = ApiTestClient.RefreshTokenFrom(refreshed);

        await CleanUpAsync();
        using var replayed = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", used);
        using var afterwards = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", current);

        Assert.Equal(HttpStatusCode.Unauthorized, replayed.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, afterwards.StatusCode);
    }

    private static async Task<string> RegisterAsync(HttpClient client)
    {
        using var response = await client.PostAsJsonAsync("/auth/register", ApiTestClient.RegisterBody(ApiTestClient.NewEmail()), Token);
        return ApiTestClient.RefreshTokenFrom(response);
    }

    private Task<int> CleanUpAsync() =>
        ApiTestClient.QueryDatabaseAsync(factory, db => ExpiredSessionCleanup.DeleteExpiredAsync(db, DateTimeOffset.UtcNow, Token));

    private Task<int> ExpireAsync(string token, DateTimeOffset at)
    {
        var hash = factory.Services.GetRequiredService<TokenService>().HashRefreshToken(token);
        return ApiTestClient.QueryDatabaseAsync(factory, db => db.RefreshTokens
            .Where(stored => stored.TokenHash == hash)
            .ExecuteUpdateAsync(setters => setters.SetProperty(stored => stored.ExpiresAt, at), Token));
    }

    private Task<bool> ExistsAsync(string token)
    {
        var hash = factory.Services.GetRequiredService<TokenService>().HashRefreshToken(token);
        return ApiTestClient.QueryDatabaseAsync(factory, db => db.RefreshTokens.AnyAsync(stored => stored.TokenHash == hash, Token));
    }
}
