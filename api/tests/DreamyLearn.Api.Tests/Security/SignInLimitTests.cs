using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;

namespace DreamyLearn.Api.Tests.Security;

// Every call comes from another address, so only the limit per account can stop it.
[Trait("Category", "Integration")]
[Trait(Attack.Number, "A3")]
[Collection("postgres")]
public sealed class SignInLimitTests(PostgresApiFactory factory)
{
    private const int FreeMisses = 5;
    private const string WrongPassword = "wrong-horse-battery";

    public static TheoryData<AccountKind> Kinds => [AccountKind.Parent, AccountKind.Staff];

    [Theory]
    [MemberData(nameof(Kinds))]
    public async Task GuessingOneAccountFromManyAddressesStopsAfterFiveMisses(AccountKind kind)
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        var account = await AccountAsync(client, kind);

        var answers = await Attack.AtOnceAsync(() => LoginAsync(client, kind, account.Email, WrongPassword));

        Assert.Equal(FreeMisses, answers.Count(answer => answer == HttpStatusCode.Unauthorized));
        Assert.Equal(Attack.CallsAtOnce - FreeMisses, answers.Count(answer => answer == HttpStatusCode.TooManyRequests));
    }

    [Theory]
    [MemberData(nameof(Kinds))]
    public async Task AnUnknownEmailIsLimitedInTheSameWay(AccountKind kind)
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        var known = await AccountAsync(client, kind);
        var unknown = ApiTestClient.NewEmail();

        for (var miss = 0; miss <= FreeMisses; miss++)
        {
            using var knownAnswer = await LoginAsync(client, kind, known.Email, WrongPassword);
            using var unknownAnswer = await LoginAsync(client, kind, unknown, WrongPassword);

            Assert.Equal(knownAnswer.StatusCode, unknownAnswer.StatusCode);
            Assert.Equal(await ApiTestClient.ErrorCodesAsync(knownAnswer), await ApiTestClient.ErrorCodesAsync(unknownAnswer));
            Assert.Equal(knownAnswer.Headers.Contains("Retry-After"), unknownAnswer.Headers.Contains("Retry-After"));
        }
    }

    [Theory]
    [MemberData(nameof(Kinds))]
    public async Task TheOwnerStillSignsInOnAKnownDevice(AccountKind kind)
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        var account = await AccountAsync(client, kind);
        await Attack.AtOnceAsync(() => LoginAsync(client, kind, account.Email, WrongPassword));

        using var elsewhere = await LoginAsync(client, kind, account.Email, account.Password);
        using var knownDevice = await LoginAsync(client, kind, account.Email, account.Password, account.RefreshToken);

        Assert.Equal(HttpStatusCode.TooManyRequests, elsewhere.StatusCode);
        Assert.True(elsewhere.Headers.Contains("Retry-After"));
        Assert.Equal(HttpStatusCode.OK, knownDevice.StatusCode);
    }

    [Theory]
    [MemberData(nameof(Kinds))]
    public async Task AKnownDeviceOfAnotherAccountDoesNotHelp(AccountKind kind)
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        var victim = await AccountAsync(client, kind);
        var attacker = await AccountAsync(client, kind);

        var answers = await Attack.AtOnceAsync(() => LoginAsync(client, kind, victim.Email, WrongPassword, attacker.RefreshToken));

        Assert.Equal(FreeMisses, answers.Count(answer => answer == HttpStatusCode.Unauthorized));
    }

    [Theory]
    [MemberData(nameof(Kinds))]
    public async Task ARightPasswordClearsTheMisses(AccountKind kind)
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        var account = await AccountAsync(client, kind);

        for (var round = 0; round < 3; round++)
        {
            for (var miss = 1; miss < FreeMisses; miss++)
            {
                using var missed = await LoginAsync(client, kind, account.Email, WrongPassword);
                Assert.Equal(HttpStatusCode.Unauthorized, missed.StatusCode);
            }

            using var right = await LoginAsync(client, kind, account.Email, account.Password);
            Assert.Equal(HttpStatusCode.OK, right.StatusCode);
        }
    }

    private async Task<SignInAccount> AccountAsync(HttpClient client, AccountKind kind)
    {
        if (kind == AccountKind.Staff)
        {
            var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
            using var login = await StaffTestAccounts.LoginAsync(client, staff.Email, StaffTestAccounts.Password);
            return new SignInAccount(staff.Email, StaffTestAccounts.Password, StaffTestAccounts.StaffRefreshTokenFrom(login));
        }

        var email = ApiTestClient.NewEmail();
        using var register = await client.PostAsJsonAsync("/auth/register", ApiTestClient.RegisterBody(email), TestContext.Current.CancellationToken);
        return new SignInAccount(email, ApiTestClient.Password, ApiTestClient.RefreshTokenFrom(register));
    }

    private static async Task<HttpResponseMessage> LoginAsync(HttpClient client, AccountKind kind, string email, string password, string? refreshToken = null)
    {
        var staff = kind == AccountKind.Staff;
        using var request = new HttpRequestMessage(HttpMethod.Post, staff ? "/staff/login" : "/auth/login")
        {
            Content = JsonContent.Create(new { email, password }),
        };
        Attack.FromAnotherAddress(request);
        if (refreshToken is not null)
        {
            request.Headers.Add("Cookie", $"{(staff ? StaffTestAccounts.StaffRefreshCookieName : ApiTestClient.RefreshCookieName)}={refreshToken}");
        }

        return await client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    private sealed record SignInAccount(string Email, string Password, string RefreshToken);
}
