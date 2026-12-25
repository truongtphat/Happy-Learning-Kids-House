using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

// The steps of asking for access and deciding, for the tests about AI access.
public static class AiAccessClient
{
    public static Dictionary<string, object?> RequestBody(string email) => new()
    {
        ["name"] = "Minh Anh",
        ["email"] = email,
        ["password"] = ApiTestClient.Password,
        ["reason"] = "Scenes for the forest",
        ["areas"] = new[] { AiAreas.Scenes },
        ["termsVersion"] = ContributorTerms.Current,
    };

    // The settings are one row for the whole database, so each test sets what it needs.
    public static async Task SetAsync(HttpClient admin, bool accessOn, bool requestsOn)
    {
        using var response = await admin.PutAsJsonAsync("/staff/ai-access/settings", new { accessOn, requestsOn }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    public static async Task<HttpResponseMessage> RequestAsync(HttpClient client, object body, string? address = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/ai-access/requests") { Content = JsonContent.Create(body) };
        request.Headers.Add("X-Forwarded-For", address ?? Attack.RandomAddress());
        return await client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    public static Task<StaffUser?> FindAsync(WebApplicationFactory<Program> factory, string email) =>
        ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.StaffUsers.AsNoTracking().FirstOrDefaultAsync(staff => staff.Email == email, TestContext.Current.CancellationToken));

    // Asks as a stranger does and returns the account that waits.
    public static async Task<StaffAccount> AskAsync(PostgresApiFactory factory, HttpClient admin)
    {
        await SetAsync(admin, accessOn: true, requestsOn: true);
        var email = ApiTestClient.NewEmail();
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);
        using var response = await RequestAsync(anonymous, RequestBody(email));
        Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);

        return new StaffAccount((await FindAsync(factory, email))!.Id, email);
    }

    public static async Task<HttpClient> SignInAsync(PostgresApiFactory factory, string email, string password = ApiTestClient.Password)
    {
        var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var response = await StaffTestAccounts.LoginAsync(client, email, password);
        var session = await ApiTestClient.ReadAsync<AuthResponse>(response);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);
        return client;
    }

    public static async Task<StaffMeResponse> MeAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<StaffMeResponse>("/staff/me", TestContext.Current.CancellationToken))!;

    public static Task<HttpResponseMessage> ApproveAsync(HttpClient admin, Guid id, string? checkWord, params string[] areas) =>
        admin.PostAsJsonAsync($"/staff/ai-access/people/{id}/approve", new { checkWord, areas }, TestContext.Current.CancellationToken);

    public static async Task<NewGuestResponse> AddGuestAsync(HttpClient admin, int days = 7)
    {
        using var response = await admin.PostAsJsonAsync(
            "/staff/ai-access/guests",
            new { name = "Guest", areas = new[] { AiAreas.Scenes }, days, acceptedTerms = true },
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await ApiTestClient.ReadAsync<NewGuestResponse>(response);
    }
}
