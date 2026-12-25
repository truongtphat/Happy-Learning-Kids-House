using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using DreamyLearn.Api.Features.AiSignIn;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.WebUtilities;

namespace DreamyLearn.Api.Tests.Integration;

public sealed record AiTokens(string Access, string Refresh);

// Does what an AI tool and the browser do, step by step, so that a test can cheat at each of them.
public sealed class AiToolClient(WebApplicationFactory<Program> factory) : IDisposable
{
    public const string ClaudeCode = "https://claude.ai/oauth/claude-code-client-metadata";
    public const string WayBack = "http://localhost:45597/callback";
    public const string McpAddress = "https://localhost/mcp";

    private readonly HttpClient _http = factory.CreateClient(new WebApplicationFactoryClientOptions
    {
        BaseAddress = new Uri("https://localhost"),
        AllowAutoRedirect = false,
        HandleCookies = false,
    });

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public HttpClient Http => _http;

    public string Verifier { get; } = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));

    public void Dispose() => _http.Dispose();

    public static string? Read(Uri address, string name) =>
        QueryHelpers.ParseQuery(address.Query).TryGetValue(name, out var value) ? value.ToString() : null;

    // Opens the sign-in and returns where the browser is sent. A changed value of null leaves the parameter out.
    public async Task<Uri> OpenAsync(params (string Name, string? Value)[] changes)
    {
        var query = new Dictionary<string, string?>
        {
            ["response_type"] = "code",
            ["client_id"] = ClaudeCode,
            ["redirect_uri"] = WayBack,
            ["code_challenge"] = WebEncoders.Base64UrlEncode(SHA256.HashData(Encoding.ASCII.GetBytes(Verifier))),
            ["code_challenge_method"] = "S256",
            ["scope"] = "studio offline_access",
            ["resource"] = McpAddress,
            ["state"] = "state-of-the-tool",
        };
        foreach (var (name, value) in changes)
        {
            query[name] = value;
        }

        return await FollowAsync(QueryHelpers.AddQueryString("/connect/authorize", query.Where(pair => pair.Value is not null)));
    }

    public async Task<Uri> FollowAsync(string address)
    {
        using var response = await _http.GetAsync(address, Token);
        Assert.Equal(HttpStatusCode.Redirect, response.StatusCode);
        return response.Headers.Location!;
    }

    public async Task<Guid> AskAsync() => Guid.Parse(Read(await OpenAsync(), "request")!);

    public static Task<HttpResponseMessage> AnswerAsync(HttpClient person, Guid request, bool allow = true) =>
        person.PostAsJsonAsync($"/staff/ai-connect/{request}", new { allow }, Token);

    public static async Task<string> AnswerAddressAsync(HttpClient person, Guid request, bool allow = true)
    {
        using var response = await AnswerAsync(person, request, allow);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await ApiTestClient.ReadAsync<ConnectAnswerResponse>(response)).Address;
    }

    public async Task<string> CodeAsync(HttpClient person) =>
        Read(await FollowAsync(await AnswerAddressAsync(person, await AskAsync())), "code")!;

    public Task<HttpResponseMessage> ExchangeAsync(string code, string? verifier = null, string wayBack = WayBack, string tool = ClaudeCode) =>
        PostTokenAsync(new()
        {
            ["grant_type"] = "authorization_code",
            ["client_id"] = tool,
            ["code"] = code,
            ["redirect_uri"] = wayBack,
            ["code_verifier"] = verifier ?? Verifier,
        });

    public Task<HttpResponseMessage> RenewAsync(string refreshToken, string tool = ClaudeCode) =>
        PostTokenAsync(new()
        {
            ["grant_type"] = "refresh_token",
            ["client_id"] = tool,
            ["refresh_token"] = refreshToken,
        });

    public static async Task<AiTokens> TokensAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(Token);
        return new AiTokens(body.GetProperty("access_token").GetString()!, body.GetProperty("refresh_token").GetString()!);
    }

    public async Task<AiTokens> ConnectAsync(HttpClient person)
    {
        using var response = await ExchangeAsync(await CodeAsync(person));
        return await TokensAsync(response);
    }

    public async Task<HttpResponseMessage> CallMcpAsync(string? token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/mcp")
        {
            Content = JsonContent.Create(new
            {
                jsonrpc = "2.0",
                id = 1,
                method = "initialize",
                @params = new { protocolVersion = "2025-11-25", capabilities = new { }, clientInfo = new { name = "test", version = "1" } },
            }),
        };
        request.Headers.Accept.ParseAdd("application/json, text/event-stream");
        if (token is not null)
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }

        return await _http.SendAsync(request, Token);
    }

    public async Task<HttpStatusCode> McpStatusAsync(string? token)
    {
        using var response = await CallMcpAsync(token);
        return response.StatusCode;
    }

    private async Task<HttpResponseMessage> PostTokenAsync(Dictionary<string, string> form)
    {
        using var content = new FormUrlEncodedContent(form);
        return await _http.PostAsync("/connect/token", content, Token);
    }
}
