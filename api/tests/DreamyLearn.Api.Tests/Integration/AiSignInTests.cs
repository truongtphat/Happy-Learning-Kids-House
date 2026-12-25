using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OpenIddict.Abstractions;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AiSignInTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private const string NotAllowedPage = "https://studio.example.com/connect?problem=not_allowed";
    private const string EndedPage = "https://studio.example.com/connect?problem=ended";

    private readonly AiToolClient _tool = new(factory);
    private HttpClient _admin = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync()
    {
        _admin = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));
        await AiAccessClient.SetAsync(_admin, accessOn: true, requestsOn: false);
    }

    public ValueTask DisposeAsync()
    {
        _tool.Dispose();
        _admin.Dispose();
        return ValueTask.CompletedTask;
    }

    [Fact]
    public async Task AToolFindsTheSignInAndConnects()
    {
        using var refused = await _tool.CallMcpAsync(token: null);
        Assert.Equal(HttpStatusCode.Unauthorized, refused.StatusCode);
        Assert.Contains("https://localhost/.well-known/oauth-protected-resource/mcp", refused.Headers.WwwAuthenticate.ToString(), StringComparison.Ordinal);
        var resource = await ReadJsonAsync("/.well-known/oauth-protected-resource/mcp");
        Assert.Equal("https://localhost/", resource.GetProperty("authorization_servers")[0].GetString());

        var asked = await _tool.OpenAsync();
        Assert.StartsWith("https://studio.example.com/connect?request=", asked.AbsoluteUri, StringComparison.Ordinal);
        var address = await AiToolClient.AnswerAddressAsync(_admin, Guid.Parse(AiToolClient.Read(asked, "request")!));
        var back = await _tool.FollowAsync(address);

        Assert.StartsWith(AiToolClient.WayBack, back.AbsoluteUri, StringComparison.Ordinal);
        Assert.Equal("state-of-the-tool", AiToolClient.Read(back, "state"));
        Assert.Equal("https://localhost/", AiToolClient.Read(back, "iss"));
        using var response = await _tool.ExchangeAsync(AiToolClient.Read(back, "code")!);
        var tokens = await AiToolClient.TokensAsync(response);
        Assert.Equal(HttpStatusCode.OK, await _tool.McpStatusAsync(tokens.Access));
    }

    [Fact]
    public async Task WhatWeAnnounceIsWhatToolsNeed()
    {
        var server = await ReadJsonAsync("/.well-known/oauth-authorization-server");

        Assert.Equal("https://localhost/", server.GetProperty("issuer").GetString());
        Assert.True(server.GetProperty("client_id_metadata_document_supported").GetBoolean());
        Assert.Equal(["none"], Strings(server.GetProperty("token_endpoint_auth_methods_supported")));
        Assert.Equal(["S256"], Strings(server.GetProperty("code_challenge_methods_supported")));
        Assert.False(server.TryGetProperty("jwks_uri", out _));
        Assert.False(server.TryGetProperty("registration_endpoint", out _));
    }

    [Theory]
    [Trait(Attack.Number, "B1")]
    [InlineData("https://evil.example/client.json")]
    [InlineData("claude-code")]
    [InlineData(null)]
    public async Task AnUnknownToolGetsAPageAndNoRedirect(string? id)
    {
        Assert.Equal(NotAllowedPage, (await _tool.OpenAsync(("client_id", id))).AbsoluteUri);
    }

    [Fact]
    [Trait(Attack.Number, "B1")]
    public async Task AToolThatIsStoredButNoLongerOnTheListIsUnknown()
    {
        const string Former = "https://former.example/client.json";
        await _tool.OpenAsync();
        using (var scope = factory.Services.CreateScope())
        {
            var tools = scope.ServiceProvider.GetRequiredService<IOpenIddictApplicationManager>();
            var stored = new OpenIddictApplicationDescriptor();
            await tools.PopulateAsync(stored, (await tools.FindByClientIdAsync(AiToolClient.ClaudeCode, Token))!, Token);
            stored.ClientId = Former;
            await tools.CreateAsync(stored, Token);
        }

        Assert.Equal(NotAllowedPage, (await _tool.OpenAsync(("client_id", Former))).AbsoluteUri);
    }

    [Fact]
    [Trait(Attack.Number, "B1")]
    public async Task AnotherToolCannotUseTheCodeOrToken()
    {
        const string Codex = "https://chatgpt.com/oauth/codex/client.json";
        await _tool.OpenAsync(("client_id", Codex));

        using var code = await _tool.ExchangeAsync(await _tool.CodeAsync(_admin), tool: Codex);
        using var token = await _tool.RenewAsync((await _tool.ConnectAsync(_admin)).Refresh, tool: Codex);

        Assert.Equal(HttpStatusCode.BadRequest, code.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, token.StatusCode);
    }

    [Theory]
    [Trait(Attack.Number, "B2")]
    [InlineData("https://evil.example/callback")]
    [InlineData("http://localhost.evil.example/callback")]
    [InlineData("http://localhost@evil.example/callback")]
    [InlineData("https://localhost:45597/callback")]
    [InlineData("http://localhost:45597/callback/other")]
    [InlineData("http://localhost:45597/callback?next=x")]
    [InlineData("http://192.168.1.5:45597/callback")]
    [InlineData("https://claude.ai/api/mcp/auth_callback")]
    [InlineData("javascript:alert(1)")]
    [InlineData(null)]
    public async Task AnotherWayBackGetsAPageAndNoRedirect(string? wayBack)
    {
        Assert.Equal(NotAllowedPage, (await _tool.OpenAsync(("redirect_uri", wayBack))).AbsoluteUri);
    }

    [Theory]
    [InlineData("http://localhost:1/callback")]
    [InlineData("http://127.0.0.1:65000/callback")]
    public async Task AnyLocalPortIsFine(string wayBack)
    {
        Assert.NotNull(AiToolClient.Read(await _tool.OpenAsync(("redirect_uri", wayBack)), "request"));
    }

    [Fact]
    [Trait(Attack.Number, "B2")]
    public async Task TheAddressCannotBeChangedAfterTheAnswer()
    {
        var address = await AiToolClient.AnswerAddressAsync(_admin, await _tool.AskAsync());

        var changed = await _tool.FollowAsync(address.Replace("45597", "45598", StringComparison.Ordinal));

        Assert.Equal(EndedPage, changed.AbsoluteUri);
    }

    [Theory]
    [Trait(Attack.Number, "B4")]
    [InlineData(null, null)]
    [InlineData("plain", "a-plain-text-that-is-long-enough-to-be-a-verifier")]
    public async Task WithoutS256NothingStarts(string? method, string? challenge)
    {
        var answer = await _tool.OpenAsync(("code_challenge_method", method), ("code_challenge", challenge));

        Assert.Null(AiToolClient.Read(answer, "request"));
        Assert.Null(AiToolClient.Read(answer, "code"));
    }

    [Fact]
    [Trait(Attack.Number, "B3")]
    public async Task ThePersonSeesWhereTheAnswerGoesAndTheConnectionAfterwards()
    {
        var request = await _tool.AskAsync();
        var asked = await _admin.GetFromJsonAsync<ConnectRequestResponse>($"/staff/ai-connect/{request}", Token);
        Assert.Equal(("Claude Code", "localhost:45597", true), (asked!.Tool, asked.ReturnsTo, asked.IsLocal));

        await _tool.FollowAsync(await AiToolClient.AnswerAddressAsync(_admin, request));

        var me = await AiAccessClient.MeAsync(_admin);
        var connection = Assert.Single(await ListAsync(_admin), entry => entry.StaffId == me.Id);
        Assert.Equal("Claude Code", connection.Tool);
        Assert.Equal(1, await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.SecurityEvents.CountAsync(entry => entry.Kind == SecurityEvents.AiToolConnected && entry.StaffId == me.Id, Token)));
    }

    [Fact]
    [Trait(Attack.Number, "B8")]
    public async Task OnlyOneAnswerCounts()
    {
        var request = await _tool.AskAsync();
        using var other = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));

        var answers = await Attack.AtOnceAsync(() => AiToolClient.AnswerAsync(_admin, request));
        using var late = await AiToolClient.AnswerAsync(other, request);
        using var read = await other.GetAsync($"/staff/ai-connect/{request}", Token);

        Assert.Equal(1, answers.Count(answer => answer == HttpStatusCode.OK));
        Assert.Equal(HttpStatusCode.NotFound, late.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
    }

    [Fact]
    [Trait(Attack.Number, "B8")]
    public async Task TheAnswerWorksOnce()
    {
        var address = await AiToolClient.AnswerAddressAsync(_admin, await _tool.AskAsync());

        var ways = await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => _tool.FollowAsync(address)));

        Assert.Single(ways, way => AiToolClient.Read(way, "code") is not null);
        Assert.Equal(9, ways.Count(way => way.AbsoluteUri == EndedPage));
    }

    [Fact]
    [Trait(Attack.Number, "B8")]
    public async Task ARequestEndsAfterTenMinutes()
    {
        var request = await _tool.AskAsync();
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.AiConnectRequests
            .Where(stored => stored.Id == request)
            .ExecuteUpdateAsync(setters => setters.SetProperty(stored => stored.ExpiresAt, stored => stored.ExpiresAt.AddMinutes(-10)), Token));

        using var answer = await AiToolClient.AnswerAsync(_admin, request);

        Assert.Equal([ConnectionEndpoints.RequestEnded], await ApiTestClient.ErrorCodesAsync(answer));
    }

    // Opening a prepared link, or having the cookie, is not enough: the Studio's own page must send its access token.
    [Fact]
    [Trait(Attack.Number, "B8")]
    public async Task ACookieAloneAllowsNothingAndNoPageCanBeFramed()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var login = await StaffTestAccounts.LoginAsync(_tool.Http, staff.Email, StaffTestAccounts.Password);
        using var withCookie = new HttpRequestMessage(HttpMethod.Post, $"/staff/ai-connect/{await _tool.AskAsync()}") { Content = JsonContent.Create(new { allow = true }) };
        withCookie.Headers.Add("Cookie", $"{StaffTestAccounts.StaffRefreshCookieName}={StaffTestAccounts.StaffRefreshTokenFrom(login)}");

        using var answer = await _tool.Http.SendAsync(withCookie, Token);

        Assert.Equal(HttpStatusCode.Unauthorized, answer.StatusCode);
        Assert.Contains("frame-ancestors 'none'", answer.Headers.GetValues("Content-Security-Policy").Single(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task DoNotAllowTellsTheTool()
    {
        var back = await _tool.FollowAsync(await AiToolClient.AnswerAddressAsync(_admin, await _tool.AskAsync(), allow: false));

        Assert.StartsWith(AiToolClient.WayBack, back.AbsoluteUri, StringComparison.Ordinal);
        Assert.Equal("access_denied", AiToolClient.Read(back, "error"));
        Assert.Null(AiToolClient.Read(back, "code"));
    }

    [Theory]
    [InlineData(StaffRole.Contributor, AccessState.Waiting)]
    [InlineData(StaffRole.Contributor, AccessState.Declined)]
    [InlineData(StaffRole.Contributor, AccessState.Paused)]
    [InlineData(StaffRole.Reviewer, AccessState.Paused)]
    public async Task WithoutAccessNobodyConnects(StaffRole role, AccessState state)
    {
        using var person = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, role, state));

        using var answer = await AiToolClient.AnswerAsync(person, await _tool.AskAsync());

        Assert.Equal([ConnectionEndpoints.NoAccess], await ApiTestClient.ErrorCodesAsync(answer));
    }

    [Fact]
    public async Task AccessThatEndsAfterTheAnswerStopsTheSignIn()
    {
        var address = await AiToolClient.AnswerAddressAsync(_admin, await _tool.AskAsync());
        await AiAccessClient.SetAsync(_admin, accessOn: false, requestsOn: false);

        Assert.Equal("access_denied", AiToolClient.Read(await _tool.FollowAsync(address), "error"));
    }

    [Fact]
    [Trait(Attack.Number, "B10")]
    public async Task AFalseHostNameChangesNoAddress()
    {
        foreach (var path in new[] { "/.well-known/oauth-authorization-server", "/.well-known/oauth-protected-resource/mcp", "/mcp" })
        {
            using var request = new HttpRequestMessage(path == "/mcp" ? HttpMethod.Post : HttpMethod.Get, path);
            request.Headers.Host = "evil.example";
            using var response = await _tool.Http.SendAsync(request, Token);

            var everything = response.Headers + await response.Content.ReadAsStringAsync(Token);
            Assert.DoesNotContain("evil.example", everything, StringComparison.Ordinal);
        }
    }

    [Fact]
    [Trait(Attack.Number, "F3")]
    public async Task AParentAccountCannotConnect()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var request = await _tool.AskAsync();

        using var read = await parent.GetAsync($"/staff/ai-connect/{request}", Token);
        using var answer = await AiToolClient.AnswerAsync(parent, request);

        Assert.Equal(HttpStatusCode.Forbidden, read.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, answer.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, await _tool.McpStatusAsync(parent.DefaultRequestHeaders.Authorization!.Parameter));
    }

    private static async Task<List<AiConnectionResponse>> ListAsync(HttpClient person) =>
        (await person.GetFromJsonAsync<List<AiConnectionResponse>>("/staff/ai-connections", Token))!;

    private async Task<JsonElement> ReadJsonAsync(string path) =>
        await _tool.Http.GetFromJsonAsync<JsonElement>(path, Token);

    private static List<string?> Strings(JsonElement list) => list.EnumerateArray().Select(entry => entry.GetString()).ToList();
}
