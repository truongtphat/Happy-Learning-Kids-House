using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Features.StaffAuth.SecondStep;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Security;

// The attacker always knows the password. `_online` runs with the rule that applies outside development.
[Trait("Category", "Integration")]
[Trait(Attack.Number, "A8")]
[Collection("postgres")]
public sealed class SecondStepTests : IDisposable
{
    private const string KnownCookie = "dl_staff_known";

    private readonly PostgresApiFactory _factory;
    private readonly WebApplicationFactory<Program> _online;
    private readonly HttpClient _client;

    public SecondStepTests(PostgresApiFactory factory)
    {
        _factory = factory;
        _online = factory.WithWebHostBuilder(builder => builder.UseSetting("SecondStep:Required", "true"));
        _client = ApiTestClient.CreateAnonymousClient(_online, handleCookies: false);
    }

    public void Dispose()
    {
        _client.Dispose();
        _online.Dispose();
    }

    [Theory]
    [InlineData(StaffRole.Admin)]
    [InlineData(StaffRole.Reviewer)]
    public async Task ThePasswordAloneOpensNothing(StaffRole role)
    {
        var (staff, _, _) = await SetUpAsync(role);

        using var response = await StaffTestAccounts.LoginAsync(_client, staff.Email, StaffTestAccounts.Password);
        var answer = await ApiTestClient.ReadAsync<StaffLoginResponse>(response);

        Assert.Equal((null, "code"), (answer.AccessToken, answer.Next));
        Assert.False(response.Headers.Contains("Set-Cookie"));
        // The ticket is refused as an access token, and for replacing the owner's phone.
        using var asToken = await GetMeAsync(answer.Ticket!);
        Assert.Equal(HttpStatusCode.Unauthorized, asToken.StatusCode);
        using var newPhone = await PostAsync("/staff/second-step/setup", new { ticket = answer.Ticket });
        Assert.Equal([SecondStepEndpoints.TicketNotValid], await ApiTestClient.ErrorCodesAsync(newPhone));
    }

    [Fact]
    public async Task ACodeWorksOnceEvenAtTheSameMoment()
    {
        var (staff, secret, _) = await SetUpAsync();
        var ticket = await TicketAsync(staff);
        var code = await NextCodeAsync(staff, secret);

        // Four at once stay below the limit for wrong codes, so only the rule "once" can stop them.
        var answers = await Attack.AtOnceAsync(() => EnterAsync(ticket, code), calls: 4);

        Assert.Equal(1, answers.Count(answer => answer == HttpStatusCode.OK));
        Assert.Equal(3, answers.Count(answer => answer == HttpStatusCode.BadRequest));
    }

    [Fact]
    public async Task GuessingStopsAfterFiveCodes()
    {
        var (staff, secret, _) = await SetUpAsync();
        var ticket = await TicketAsync(staff);
        var old = Totp.CodeAt(secret, Totp.StepAt(DateTimeOffset.UtcNow) - 5);

        var answers = await Attack.AtOnceAsync(() => EnterAsync(ticket, old));

        Assert.Equal(5, answers.Count(answer => answer == HttpStatusCode.BadRequest));
        Assert.Equal(Attack.CallsAtOnce - 5, answers.Count(answer => answer == HttpStatusCode.TooManyRequests));
        // A new ticket does not start the count again.
        using var again = await EnterAsync(await TicketAsync(staff), await NextCodeAsync(staff, secret));
        Assert.Equal(HttpStatusCode.TooManyRequests, again.StatusCode);
    }

    [Fact]
    public async Task ARecoveryCodeWorksOnceAndOnlyForItsOwner()
    {
        var (staff, _, codes) = await SetUpAsync();
        var (other, _, _) = await SetUpAsync();

        using var stolen = await EnterAsync(await TicketAsync(other), codes[0]);
        using var first = await EnterAsync(await TicketAsync(staff), codes[0].ToLowerInvariant());
        using var second = await EnterAsync(await TicketAsync(staff), codes[0]);

        Assert.Equal(RecoveryCodes.Count, codes.Distinct(StringComparer.Ordinal).Count());
        Assert.Equal(HttpStatusCode.BadRequest, stolen.StatusCode);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, second.StatusCode);
    }

    [Fact]
    public async Task OldForeignOrChangedTicketsAreRefused()
    {
        var (staff, secret, _) = await SetUpAsync();
        var account = (await AiAccessClient.FindAsync(_factory, staff.Email))!;
        var tickets = _online.Services.GetRequiredService<SecondStepTickets>();
        var now = DateTimeOffset.UtcNow;
        var late = tickets.Create(account, SecondStepRules.EnterCode, now.AddMinutes(-6));
        var forSetup = tickets.Create(account, SecondStepRules.SetUp, now);
        var earlierRound = await TicketAsync(staff);
        await ApiTestClient.QueryDatabaseAsync(_factory, db => db.StaffUsers
            .Where(person => person.Id == staff.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(person => person.SessionRound, person => person.SessionRound + 1), TestContext.Current.CancellationToken));

        foreach (var ticket in new[] { late, forSetup, earlierRound, earlierRound[..^3] + "abc", "made-up", null })
        {
            using var answer = await EnterAsync(ticket, await NextCodeAsync(staff, secret));
            Assert.Equal([SecondStepEndpoints.TicketNotValid], await ApiTestClient.ErrorCodesAsync(answer));
        }
    }

    [Fact]
    public async Task OnlineAnAdminWithoutASecondStepHasNoAccess()
    {
        var staff = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Admin);
        // A session from before the rule, and one more from a computer where it is optional.
        using var login = await StaffTestAccounts.LoginAsync(ApiTestClient.CreateAnonymousClient(_factory, handleCookies: false), staff.Email, StaffTestAccounts.Password);
        var early = await ApiTestClient.ReadAsync<AuthResponse>(login);

        using var access = await GetMeAsync(early.AccessToken);
        using var refresh = await StaffTestAccounts.PostWithStaffRefreshCookieAsync(_client, "/staff/refresh", StaffTestAccounts.StaffRefreshTokenFrom(login));
        var renewed = await ApiTestClient.ReadAsync<AuthResponse>(refresh);
        using var afterRefresh = await GetMeAsync(renewed.AccessToken);

        Assert.Equal(HttpStatusCode.Unauthorized, access.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, afterRefresh.StatusCode);
    }

    [Fact]
    public async Task SettingItUpEndsSessionsThatHadOnlyThePassword()
    {
        var staff = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Author);
        using var stolen = await StaffTestAccounts.SignInAsync(_factory, staff);
        using var owner = await StaffTestAccounts.SignInAsync(_factory, staff);

        using var start = await owner.PostAsJsonAsync("/staff/second-step/setup", new { }, TestContext.Current.CancellationToken);
        var setup = await ApiTestClient.ReadAsync<SecondStepSetupResponse>(start);
        using var wrong = await owner.PostAsJsonAsync("/staff/second-step/setup/confirm", new { code = "abcdef" }, TestContext.Current.CancellationToken);
        using var stillWorks = await stolen.GetAsync("/staff/me", TestContext.Current.CancellationToken);
        using var confirm = await owner.PostAsJsonAsync(
            "/staff/second-step/setup/confirm",
            new { code = CurrentCode(FromBase32(setup.Secret)) },
            TestContext.Current.CancellationToken);
        using var ended = await stolen.GetAsync("/staff/me", TestContext.Current.CancellationToken);

        Assert.Equal([SecondStepEndpoints.WrongCode], await ApiTestClient.ErrorCodesAsync(wrong));
        Assert.Equal(HttpStatusCode.OK, stillWorks.StatusCode);
        Assert.Equal(HttpStatusCode.OK, confirm.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, ended.StatusCode);
        Assert.StartsWith($"otpauth://totp/DreamyLearn:{Uri.EscapeDataString(staff.Email)}?", setup.Address, StringComparison.Ordinal);
    }

    [Fact]
    public async Task ARememberedComputerSkipsTheCodeForItsOwnerOnly()
    {
        var (staff, secret, _) = await SetUpAsync();
        var (other, _, _) = await SetUpAsync();
        using var entered = await EnterAsync(await TicketAsync(staff), await NextCodeAsync(staff, secret), rememberComputer: true);
        var cookie = CookieFrom(entered);

        Assert.Null((await LoginAsync(staff, cookie)).Next);
        Assert.Equal("code", (await LoginAsync(other, cookie)).Next);
        Assert.Equal("code", (await LoginAsync(staff, "made-up")).Next);

        await ApiTestClient.QueryDatabaseAsync(_factory, db => db.KnownComputers
            .Where(computer => computer.StaffId == staff.Id)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(computer => computer.ExpiresAt, DateTimeOffset.UtcNow.AddSeconds(-1)),
                TestContext.Current.CancellationToken));
        Assert.Equal("code", (await LoginAsync(staff, cookie)).Next);
    }

    [Fact]
    public async Task TheServerCommandRemovesTheStepAndEndsAllSessions()
    {
        var (staff, secret, _) = await SetUpAsync();
        using var entered = await EnterAsync(await TicketAsync(staff), await NextCodeAsync(staff, secret), rememberComputer: true);
        var session = await ApiTestClient.ReadAsync<AuthResponse>(entered);

        Assert.Equal(1, await ResetSecondStepCommand.RunAsync(_online.Services, ApiTestClient.NewEmail()));
        Assert.Equal(0, await ResetSecondStepCommand.RunAsync(_online.Services, staff.Email));

        using var me = await GetMeAsync(session.AccessToken);
        Assert.Equal(HttpStatusCode.Unauthorized, me.StatusCode);
        Assert.Equal("setup", (await LoginAsync(staff, CookieFrom(entered))).Next);
    }

    [Fact]
    public async Task AnOpenStudioCannotGiveRightsWithoutThePassword()
    {
        var admin = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Admin);
        var person = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Contributor, AccessState.Paused);
        using var open = await OpenStudioAsync(admin, passwordAge: TimeSpan.FromMinutes(10));
        var one = $"/staff/ai-access/people/{person.Id}";
        (HttpMethod Method, string Path, object Body)[] sensitive =
        [
            (HttpMethod.Post, $"{one}/approve", new { checkWord = "apple apple", areas = new[] { AiAreas.Scenes } }),
            (HttpMethod.Post, $"{one}/password-link", new { }),
            (HttpMethod.Patch, one, new { paused = false }),
            (HttpMethod.Patch, one, new { areas = new[] { AiAreas.Scenes } }),
            (HttpMethod.Post, "/staff/ai-access/guests", new { name = "Guest", areas = new[] { AiAreas.Scenes }, days = 7, acceptedTerms = true }),
            (HttpMethod.Put, "/staff/ai-access/settings", new { accessOn = true, requestsOn = false }),
            (HttpMethod.Post, "/staff/second-step/setup", new { }),
        ];

        foreach (var (method, path, body) in sensitive)
        {
            using var answer = await SendAsync(open, method, path, body);
            Assert.Equal(HttpStatusCode.Forbidden, answer.StatusCode);
            Assert.Equal([FreshPassword.PasswordNeeded], await ApiTestClient.ErrorCodesAsync(answer));
        }

        // Taking rights away never waits for a password.
        using var pause = await SendAsync(open, HttpMethod.Patch, one, new { paused = true });
        using var off = await SendAsync(open, HttpMethod.Put, "/staff/ai-access/settings", new { accessOn = false, requestsOn = false });
        Assert.Equal(HttpStatusCode.OK, pause.StatusCode);
        Assert.Equal(HttpStatusCode.OK, off.StatusCode);
    }

    [Fact]
    public async Task ThePasswordAgainOpensTheSensitiveStepsAndCannotBeGuessed()
    {
        var admin = await StaffTestAccounts.SeedAsync(_factory, StaffRole.Admin);
        using var open = await OpenStudioAsync(admin, passwordAge: null);

        using var right = await ConfirmPasswordAsync(open, StaffTestAccounts.Password);
        var fresh = await ApiTestClient.ReadAsync<AuthResponse>(right);
        using var client = ApiTestClient.CreateAnonymousClient(_factory);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", fresh.AccessToken);
        Assert.NotEqual(Guid.Empty, (await AiAccessClient.AddGuestAsync(client)).Id);

        var guesses = await Attack.AtOnceAsync(() => ConfirmPasswordAsync(open, "wrong-horse-battery"));
        Assert.Equal(5, guesses.Count(answer => answer == HttpStatusCode.BadRequest));
        Assert.Equal(Attack.CallsAtOnce - 5, guesses.Count(answer => answer == HttpStatusCode.TooManyRequests));
    }

    private async Task<(StaffAccount Staff, byte[] Secret, IReadOnlyList<string> RecoveryCodes)> SetUpAsync(StaffRole role = StaffRole.Admin)
    {
        var staff = await StaffTestAccounts.SeedAsync(_factory, role);
        var login = await LoginAsync(staff);
        Assert.Equal("setup", login.Next);

        using var start = await PostAsync("/staff/second-step/setup", new { ticket = login.Ticket });
        var secret = FromBase32((await ApiTestClient.ReadAsync<SecondStepSetupResponse>(start)).Secret);
        using var confirm = await PostAsync("/staff/second-step/setup/confirm", new { ticket = login.Ticket, code = CurrentCode(secret) });
        Assert.Equal(HttpStatusCode.OK, confirm.StatusCode);
        return (staff, secret, (await ApiTestClient.ReadAsync<SecondStepConfirmResponse>(confirm)).RecoveryCodes);
    }

    // Forgets the last used code, because the next one would come only 30 seconds later.
    private async Task<string> NextCodeAsync(StaffAccount staff, byte[] secret)
    {
        await ApiTestClient.QueryDatabaseAsync(_factory, db => db.SecondSteps
            .Where(step => step.StaffId == staff.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(step => step.LastUsedStep, 0), TestContext.Current.CancellationToken));
        return CurrentCode(secret);
    }

    internal static string CurrentCode(byte[] secret) => Totp.CodeAt(secret, Totp.StepAt(DateTimeOffset.UtcNow));

    internal static byte[] FromBase32(string text)
    {
        const string Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        var bits = string.Concat(text.Select(letter => Convert.ToString(Alphabet.IndexOf(letter, StringComparison.Ordinal), 2).PadLeft(5, '0')));
        return [.. bits.Chunk(8).Where(chunk => chunk.Length == 8).Select(chunk => Convert.ToByte(new string(chunk), 2))];
    }

    private async Task<string> TicketAsync(StaffAccount staff) => (await LoginAsync(staff)).Ticket!;

    private async Task<StaffLoginResponse> LoginAsync(StaffAccount staff, string? knownCookie = null)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/staff/login")
        {
            Content = JsonContent.Create(new { email = staff.Email, password = StaffTestAccounts.Password }),
        };
        Attack.FromAnotherAddress(request);
        if (knownCookie is not null)
        {
            request.Headers.Add("Cookie", $"{KnownCookie}={knownCookie}");
        }

        using var response = await _client.SendAsync(request, TestContext.Current.CancellationToken);
        return await ApiTestClient.ReadAsync<StaffLoginResponse>(response);
    }

    private Task<HttpResponseMessage> EnterAsync(string? ticket, string code, bool rememberComputer = false) =>
        PostAsync("/staff/second-step", new { ticket, code, rememberComputer });

    private Task<HttpResponseMessage> PostAsync(string path, object body) =>
        _client.PostAsJsonAsync(path, body, TestContext.Current.CancellationToken);

    private Task<HttpResponseMessage> GetMeAsync(string accessToken)
    {
        var request = new HttpRequestMessage(HttpMethod.Get, "/staff/me");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        return _client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    private static string CookieFrom(HttpResponseMessage response) =>
        response.Headers.GetValues("Set-Cookie")
            .First(cookie => cookie.StartsWith($"{KnownCookie}=", StringComparison.Ordinal))
            .Split(';')[0][(KnownCookie.Length + 1)..];

    private async Task<HttpClient> OpenStudioAsync(StaffAccount account, TimeSpan? passwordAge)
    {
        var staff = (await AiAccessClient.FindAsync(_factory, account.Email))!;
        var now = DateTimeOffset.UtcNow;
        var client = ApiTestClient.CreateAnonymousClient(_factory);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue(
            "Bearer",
            _factory.Services.GetRequiredService<TokenService>().CreateStaffAccessToken(staff, now, now - passwordAge));
        return client;
    }

    private static Task<HttpResponseMessage> ConfirmPasswordAsync(HttpClient client, string password) =>
        client.PostAsJsonAsync("/staff/confirm-password", new { password }, TestContext.Current.CancellationToken);

    private static Task<HttpResponseMessage> SendAsync(HttpClient client, HttpMethod method, string path, object body) =>
        client.SendAsync(new HttpRequestMessage(method, path) { Content = JsonContent.Create(body) }, TestContext.Current.CancellationToken);
}
