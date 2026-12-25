using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OpenIddict.EntityFrameworkCore.Models;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AiTokenTests : IAsyncLifetime
{
    private readonly PostgresApiFactory _factory;
    private readonly ShiftedClock _clock = new();
    private readonly WebApplicationFactory<Program> _shifted;
    private readonly AiToolClient _tool;
    private StaffAccount _account = null!;
    private HttpClient _person = null!;

    public AiTokenTests(PostgresApiFactory factory)
    {
        _factory = factory;
        _shifted = factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services => services.AddSingleton<TimeProvider>(_clock)));
        _tool = new AiToolClient(_shifted);
    }

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync()
    {
        _account = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Admin);
        _person = await StaffTestAccounts.SignInAsync(_shifted, _account);
        await AiAccessClient.SetAsync(_person, accessOn: true, requestsOn: false);
    }

    public async ValueTask DisposeAsync()
    {
        _tool.Dispose();
        _person.Dispose();
        await _shifted.DisposeAsync();
    }

    [Fact]
    public async Task AnEndedAccessTokenIsRenewedAndTheConnectionStays()
    {
        var first = await _tool.ConnectAsync(_person);
        _clock.Offset = TimeSpan.FromMinutes(16);
        Assert.Equal(HttpStatusCode.Unauthorized, await _tool.McpStatusAsync(first.Access));

        var second = await RenewAsync(first.Refresh);

        Assert.NotEqual(first.Refresh, second.Refresh);
        Assert.Equal(HttpStatusCode.OK, await _tool.McpStatusAsync(second.Access));
    }

    [Fact]
    public async Task NinetyDaysCountFromTheLastUse()
    {
        var first = await _tool.ConnectAsync(_person);
        _clock.Offset = TimeSpan.FromDays(80);
        var second = await RenewAsync(first.Refresh);
        _clock.Offset = TimeSpan.FromDays(160);
        var third = await RenewAsync(second.Refresh);
        _clock.Offset = TimeSpan.FromDays(251);

        await AssertCannotRenewAsync(third.Refresh);
    }

    [Fact]
    [Trait(Attack.Number, "B4")]
    public async Task ACodeUsedTwiceEndsTheConnection()
    {
        var code = await _tool.CodeAsync(_person);
        using var owner = await _tool.ExchangeAsync(code);
        var tokens = await AiToolClient.TokensAsync(owner);

        using var copy = await _tool.ExchangeAsync(code);

        Assert.Equal(HttpStatusCode.BadRequest, copy.StatusCode);
        await AssertEndedAsync(tokens);
        Assert.Equal(1, await CountUsedTwiceAsync());
    }

    [Fact]
    [Trait(Attack.Number, "B4")]
    public async Task AStolenCodeIsUselessWithoutTheVerifierOrTooLate()
    {
        using var guessed = await _tool.ExchangeAsync(await _tool.CodeAsync(_person), verifier: new string('a', 43));
        using var otherWay = await _tool.ExchangeAsync(await _tool.CodeAsync(_person), wayBack: "http://localhost:1/callback");
        var code = await _tool.CodeAsync(_person);
        _clock.Offset = TimeSpan.FromMinutes(2);
        using var late = await _tool.ExchangeAsync(code);

        Assert.All([guessed, otherWay, late], response => Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode));
    }

    [Fact]
    [Trait(Attack.Number, "B5")]
    public async Task ACopiedRefreshTokenEndsTheConnection()
    {
        var first = await _tool.ConnectAsync(_person);
        var second = await RenewAsync(first.Refresh);

        await AssertCannotRenewAsync(first.Refresh);

        await AssertEndedAsync(second);
        Assert.Equal(1, await CountUsedTwiceAsync());
    }

    [Fact]
    [Trait(Attack.Number, "B5")]
    public async Task ARefreshTokenWorksOnceEvenAtTheSameMoment()
    {
        var tokens = await _tool.ConnectAsync(_person);

        var answers = await Attack.AtOnceAsync(() => _tool.RenewAsync(tokens.Refresh));

        // A copy that arrives early enough ends the connection before the first call is done: then nobody gets one.
        Assert.InRange(answers.Count(answer => answer == HttpStatusCode.OK), 0, 1);
        Assert.All(answers, answer => Assert.True(answer is HttpStatusCode.OK or HttpStatusCode.BadRequest));
        await AssertCannotRenewAsync(tokens.Refresh);
        Assert.DoesNotContain(await ListAsync(_person), connection => connection.StaffId == _account.Id);
    }

    [Fact]
    [Trait(Attack.Number, "B6")]
    public async Task EachKindOfTokenOpensOnlyItsOwnDoor()
    {
        var tokens = await _tool.ConnectAsync(_person);
        var studioToken = _person.DefaultRequestHeaders.Authorization!.Parameter;
        using var withMcpToken = new HttpRequestMessage(HttpMethod.Get, "/staff/me");
        withMcpToken.Headers.Authorization = new AuthenticationHeaderValue("Bearer", tokens.Access);

        using var studio = await _tool.Http.SendAsync(withMcpToken, Token);

        Assert.Equal(HttpStatusCode.Unauthorized, studio.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, await _tool.McpStatusAsync(studioToken));
        Assert.Equal(HttpStatusCode.Unauthorized, await _tool.McpStatusAsync(tokens.Refresh));
    }

    [Fact]
    [Trait(Attack.Number, "B6")]
    public async Task ATokenForAnotherServerIsNotMade()
    {
        var answer = await _tool.OpenAsync(("resource", "https://other.example/mcp"));

        Assert.Null(AiToolClient.Read(answer, "request"));
        Assert.Null(AiToolClient.Read(answer, "code"));
    }

    [Fact]
    [Trait(Attack.Number, "B7")]
    public async Task ForgedTokensAreRefused()
    {
        var real = (await _tool.ConnectAsync(_person)).Access;
        var claims = $$"""{"iss":"https://localhost/","aud":"{{AiToolClient.McpAddress}}","sub":"{{_account.Id}}","exp":4102444800,"scope":"studio"}""";
        var unsigned = $"{Encode("""{"alg":"none","typ":"at+jwt"}""")}.{Encode(claims)}.";
        var head = $"{Encode("""{"alg":"HS256","typ":"at+jwt"}""")}.{Encode(claims)}";
        var otherKey = $"{head}.{WebEncoders.Base64UrlEncode(HMACSHA256.HashData(RandomNumberGenerator.GetBytes(32), Encoding.ASCII.GetBytes(head)))}";
        var changed = (real[0] == 'A' ? 'B' : 'A') + real[1..];

        foreach (var forged in new[] { unsigned, otherKey, changed, string.Empty })
        {
            Assert.Equal(HttpStatusCode.Unauthorized, await _tool.McpStatusAsync(forged));
        }

        Assert.Equal(HttpStatusCode.OK, await _tool.McpStatusAsync(real));
    }

    [Fact]
    [Trait(Attack.Number, "B9")]
    public async Task AToolCannotAskForMoreThanThePersonHas()
    {
        var wanted = await _tool.OpenAsync(("scope", "studio offline_access admin"));
        Assert.Null(AiToolClient.Read(wanted, "request"));

        // The areas are read at each call, so taking them away works at once and also stops the renewal.
        var author = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Author);
        await SetAsync(author, areas: [AiAreas.Scenes]);
        using var person = await StaffTestAccounts.SignInAsync(_shifted, author);
        var tokens = await _tool.ConnectAsync(person);
        Assert.Equal(HttpStatusCode.OK, await _tool.McpStatusAsync(tokens.Access));

        await SetAsync(author, areas: []);

        Assert.Equal(HttpStatusCode.Forbidden, await _tool.McpStatusAsync(tokens.Access));
        await AssertCannotRenewAsync(tokens.Refresh);
    }

    [Fact]
    [Trait(Attack.Number, "B11")]
    public async Task ATokenCountsOnlyInTheHeader()
    {
        var token = (await _tool.ConnectAsync(_person)).Access;

        using var inTheAddress = await _tool.Http.PostAsJsonAsync($"/mcp?access_token={token}", new { }, Token);
        using var form = new FormUrlEncodedContent([new("access_token", token)]);
        using var inTheBody = await _tool.Http.PostAsync("/mcp", form, Token);

        Assert.Equal(HttpStatusCode.Unauthorized, inTheAddress.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, inTheBody.StatusCode);
        Assert.Equal(HttpStatusCode.OK, await _tool.McpStatusAsync(token));
    }

    [Fact]
    [Trait(Attack.Number, "B7")]
    public async Task AForgedSessionOfTheStudioIsRefused()
    {
        var real = _person.DefaultRequestHeaders.Authorization!.Parameter!.Split('.');
        // Everything is right except the signature.
        var head = $"{real[0]}.{real[1]}";
        var otherKey = $"{head}.{WebEncoders.Base64UrlEncode(HMACSHA256.HashData(RandomNumberGenerator.GetBytes(32), Encoding.ASCII.GetBytes(head)))}";
        var changed = $"{real[0]}.{Encode(Decode(real[1]).Replace("}", " }", StringComparison.Ordinal))}.{real[2]}";
        var unsigned = $"{Encode("""{"alg":"none","typ":"JWT"}""")}.{real[1]}.";

        foreach (var forged in new[] { otherKey, changed, unsigned, $"{head}." })
        {
            Assert.Equal(HttpStatusCode.Unauthorized, await StudioStatusAsync(forged));
        }

        Assert.Equal(HttpStatusCode.OK, await StudioStatusAsync(string.Join('.', real)));
    }

    [Fact]
    [Trait(Attack.Number, "C4")]
    public async Task AConnectionFromBeforeANewPasswordIsRefusedEvenIfItWasLeftOpen()
    {
        var tokens = await _tool.ConnectAsync(_person);

        await ApiTestClient.QueryDatabaseAsync(_factory, db => db.StaffUsers.Where(staff => staff.Id == _account.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(staff => staff.SessionRound, staff => staff.SessionRound + 1), Token));

        Assert.Equal(HttpStatusCode.Forbidden, await _tool.McpStatusAsync(tokens.Access));
        await AssertCannotRenewAsync(tokens.Refresh);
    }

    [Fact]
    [Trait(Attack.Number, "C4")]
    public async Task PausingWorksAtOnceAndResumingToo()
    {
        var author = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Author);
        await SetAsync(author, [AiAreas.Scenes]);
        using var person = await StaffTestAccounts.SignInAsync(_shifted, author);
        var tokens = await _tool.ConnectAsync(person);

        await SetAsync(author, [AiAreas.Scenes], AccessState.Paused);
        Assert.Equal(HttpStatusCode.Forbidden, await _tool.McpStatusAsync(tokens.Access));
        await AssertCannotRenewAsync(tokens.Refresh);

        await SetAsync(author, [AiAreas.Scenes]);
        var renewed = await RenewAsync(tokens.Refresh);
        Assert.Equal(HttpStatusCode.OK, await _tool.McpStatusAsync(renewed.Access));
    }

    [Fact]
    public async Task TheSwitchForEveryoneWorksAtOnce()
    {
        var tokens = await _tool.ConnectAsync(_person);

        await AiAccessClient.SetAsync(_person, accessOn: false, requestsOn: false);

        Assert.Equal(HttpStatusCode.Forbidden, await _tool.McpStatusAsync(tokens.Access));
    }

    [Fact]
    public async Task ANewPasswordEndsEveryConnection()
    {
        var tokens = await _tool.ConnectAsync(_person);

        using (var scope = _shifted.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<DreamyLearn.Api.Data.DreamyLearnDbContext>();
            var staff = await db.StaffUsers.FirstAsync(stored => stored.Id == _account.Id, Token);
            await scope.ServiceProvider.GetRequiredService<StaffSessions>().EndAllAsync(staff, DateTimeOffset.UtcNow, Token);
        }

        await AssertEndedAsync(tokens);
    }

    [Fact]
    public async Task OnlyTheOwnerOrAnAdminDisconnects()
    {
        var author = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Author);
        await SetAsync(author, [AiAreas.Scenes]);
        using var owner = await StaffTestAccounts.SignInAsync(_shifted, author);
        using var stranger = await StaffTestAccounts.SignInAsync(_shifted, await StaffTestAccounts.SeedAsync(_factory, StaffRole.Author));
        var tokens = await _tool.ConnectAsync(owner);
        var connection = Assert.Single(await ListAsync(owner));

        Assert.Empty(await ListAsync(stranger));
        Assert.Equal(HttpStatusCode.NotFound, await DisconnectAsync(stranger, connection.Id));
        Assert.Equal(HttpStatusCode.OK, await _tool.McpStatusAsync(tokens.Access));

        Assert.Contains(await ListAsync(_person), entry => entry.Id == connection.Id && entry.Email == author.Email);
        Assert.Equal(HttpStatusCode.NoContent, await DisconnectAsync(_person, connection.Id));
        Assert.Empty(await ListAsync(owner));
        await AssertEndedAsync(tokens);
    }

    [Fact]
    public async Task TheCleanupKeepsLivingConnectionsAndTheProofOfCopies()
    {
        var first = await _tool.ConnectAsync(_person);
        var living = await RenewAsync(first.Refresh);
        var ended = await _tool.ConnectAsync(_person);
        await AssertCannotRenewAsync((await UseAsync(ended)).Refresh);

        await ApiTestClient.QueryDatabaseAsync(_factory, async db =>
        {
            await AiSignInCleanup.DeleteOldAsync(db, DateTimeOffset.UtcNow.AddHours(2), Token);
            return true;
        });

        Assert.Single(await ListAsync(_person), entry => entry.StaffId == _account.Id);
        var subject = _account.Id.ToString();
        Assert.Equal(1, await ApiTestClient.QueryDatabaseAsync(_factory, db =>
            db.Set<OpenIddictEntityFrameworkCoreAuthorization<Guid>>().CountAsync(entry => entry.Subject == subject, Token)));
        await AssertCannotRenewAsync(first.Refresh);
        await AssertCannotRenewAsync(living.Refresh);
    }

    private Task<int> CountUsedTwiceAsync() => ApiTestClient.QueryDatabaseAsync(_factory, db => db.SecurityEvents.CountAsync(
        entry => entry.Kind == SecurityEvents.AiToolDisconnected && entry.StaffId == _account.Id && entry.Detail == UsedTwiceHandler.LogDetail, Token));

    // Uses the refresh token, so that the given pair is a copy afterwards.
    private async Task<AiTokens> UseAsync(AiTokens tokens)
    {
        await RenewAsync(tokens.Refresh);
        return tokens;
    }

    private async Task<AiTokens> RenewAsync(string refreshToken)
    {
        using var response = await _tool.RenewAsync(refreshToken);
        return await AiToolClient.TokensAsync(response);
    }

    private async Task AssertCannotRenewAsync(string refreshToken)
    {
        using var response = await _tool.RenewAsync(refreshToken);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("invalid_grant", await response.Content.ReadAsStringAsync(Token), StringComparison.Ordinal);
    }

    private async Task AssertEndedAsync(AiTokens tokens)
    {
        Assert.Equal(HttpStatusCode.Unauthorized, await _tool.McpStatusAsync(tokens.Access));
        await AssertCannotRenewAsync(tokens.Refresh);
    }

    private Task<int> SetAsync(StaffAccount account, string[] areas, AccessState? state = null) =>
        ApiTestClient.QueryDatabaseAsync(_factory, db => db.StaffUsers.Where(staff => staff.Id == account.Id).ExecuteUpdateAsync(
            setters => setters.SetProperty(staff => staff.Areas, areas).SetProperty(staff => staff.AccessState, state), Token));

    private static async Task<List<AiConnectionResponse>> ListAsync(HttpClient person) =>
        (await person.GetFromJsonAsync<List<AiConnectionResponse>>("/staff/ai-connections", Token))!;

    private static async Task<HttpStatusCode> DisconnectAsync(HttpClient person, Guid id)
    {
        using var response = await person.DeleteAsync($"/staff/ai-connections/{id}", Token);
        return response.StatusCode;
    }

    private async Task<HttpStatusCode> StudioStatusAsync(string token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/staff/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await _tool.Http.SendAsync(request, Token);
        return response.StatusCode;
    }

    private static string Decode(string text) => Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(text));

    private static string Encode(string text) => WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(text));

    private sealed class ShiftedClock : TimeProvider
    {
        public TimeSpan Offset { get; set; }

        public override DateTimeOffset GetUtcNow() => base.GetUtcNow() + Offset;
    }
}
