using System.Net.Http.Headers;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Tests.Integration;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.StaffAuth;

public sealed record StaffAccount(Guid Id, string Email);

public static class StaffTestAccounts
{
    public const string Password = "staff-password-long";
    public const string StaffRefreshCookieName = "dl_staff_refresh";

    // The staff login limit is per client IP; a fresh forwarded address per call keeps the suite from sharing one bucket.
    private const string ForwardedForHeader = "X-Forwarded-For";

    public static async Task<StaffAccount> SeedAsync(PostgresApiFactory factory, StaffRole role, AccessState? state = null)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<PasswordHasher<StaffUser>>();
        var staff = new StaffUser
        {
            Id = Guid.NewGuid(),
            Email = ApiTestClient.NewEmail(),
            PasswordHash = string.Empty,
            Role = role,
            AccessState = state,
        };
        staff.PasswordHash = hasher.HashPassword(staff, Password);
        db.StaffUsers.Add(staff);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return new StaffAccount(staff.Id, staff.Email);
    }

    public static async Task<HttpResponseMessage> LoginAsync(HttpClient client, string email, string password)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/staff/login")
        {
            Content = JsonContent.Create(new { email, password }),
        };
        request.Headers.Add(ForwardedForHeader, $"10.{Random.Shared.Next(256)}.{Random.Shared.Next(256)}.{Random.Shared.Next(1, 255)}");
        return await client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    public static async Task<HttpClient> SignInAsync(WebApplicationFactory<Program> factory, StaffAccount account)
    {
        var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var response = await LoginAsync(client, account.Email, Password);
        var session = await ApiTestClient.ReadAsync<AuthResponse>(response);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);
        return client;
    }

    public static string StaffRefreshTokenFrom(HttpResponseMessage response)
    {
        var header = response.Headers.GetValues("Set-Cookie")
            .First(cookie => cookie.StartsWith($"{StaffRefreshCookieName}=", StringComparison.Ordinal));
        return header.Split(';')[0][$"{StaffRefreshCookieName}=".Length..];
    }

    public static Task<HttpResponseMessage> PostWithStaffRefreshCookieAsync(HttpClient client, string path, string refreshToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, path);
        request.Headers.Add("Cookie", $"{StaffRefreshCookieName}={refreshToken}");
        return client.SendAsync(request, TestContext.Current.CancellationToken);
    }
}
