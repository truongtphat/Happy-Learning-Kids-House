using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Trait(Attack.Number, "A7")]
[Collection("postgres")]
public sealed class PasswordResetTests(PostgresApiFactory factory)
{
    private const string NewPassword = "a-new-long-password";

    [Fact]
    public async Task ANewPasswordEndsEverySessionAndWorksOnce()
    {
        using var admin = await AdminAsync();
        var person = await ContributorAsync();
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        using var login = await StaffTestAccounts.LoginAsync(anonymous, person.Email, StaffTestAccounts.Password);
        var refreshToken = StaffTestAccounts.StaffRefreshTokenFrom(login);
        using var oldSession = await StaffTestAccounts.SignInAsync(factory, person);
        var code = await LinkAsync(admin, person.Id);

        var answers = await Attack.AtOnceAsync(() => ResetAsync(anonymous, code, NewPassword));

        Assert.Equal(1, answers.Count(answer => answer == HttpStatusCode.NoContent));
        Assert.Equal(Attack.CallsAtOnce - 1, answers.Count(answer => answer == HttpStatusCode.BadRequest));
        using var oldAccess = await oldSession.GetAsync("/staff/me", TestContext.Current.CancellationToken);
        using var oldRefresh = await StaffTestAccounts.PostWithStaffRefreshCookieAsync(anonymous, "/staff/refresh", refreshToken);
        using var oldPassword = await StaffTestAccounts.LoginAsync(anonymous, person.Email, StaffTestAccounts.Password);
        Assert.Equal(HttpStatusCode.Unauthorized, oldAccess.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, oldRefresh.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, oldPassword.StatusCode);
        using var newSession = await AiAccessClient.SignInAsync(factory, person.Email, NewPassword);
        Assert.Equal(person.Id, (await AiAccessClient.MeAsync(newSession)).Id);
    }

    [Fact]
    public async Task NoSignInWithTheOldPasswordSurvivesTheReset()
    {
        using var admin = await AdminAsync();
        var person = await ContributorAsync();
        var code = await LinkAsync(admin, person.Id);
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory, handleCookies: false);
        var isResetSent = 0;

        await Attack.AtOnceAsync(
            () => Interlocked.Increment(ref isResetSent) == 3
                ? ResetAsync(anonymous, code, NewPassword)
                : StaffTestAccounts.LoginAsync(anonymous, person.Email, StaffTestAccounts.Password),
            calls: 5);

        var open = await ApiTestClient.QueryDatabaseAsync(factory, db => db.RefreshTokens
            .CountAsync(token => token.ParentId == person.Id && token.RevokedAt == null, TestContext.Current.CancellationToken));
        Assert.Equal(0, open);
    }

    [Fact]
    public async Task ALateOrReplacedLinkIsRefused()
    {
        using var admin = await AdminAsync();
        var person = await ContributorAsync();
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);
        var replaced = await LinkAsync(admin, person.Id);
        var late = await LinkAsync(admin, person.Id);
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.PasswordResets
            .Where(reset => reset.StaffId == person.Id)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(reset => reset.ExpiresAt, DateTimeOffset.UtcNow.AddSeconds(-1)),
                TestContext.Current.CancellationToken));

        foreach (var code in new[] { replaced, late, "made-up", null })
        {
            using var answer = await ResetAsync(anonymous, code, NewPassword);
            Assert.Equal([AiAccessErrors.LinkNotValid], await ApiTestClient.ErrorCodesAsync(answer));
        }
    }

    [Theory]
    [InlineData(StaffRole.Admin)]
    [InlineData(StaffRole.Author)]
    [InlineData(StaffRole.Reviewer)]
    public async Task OnlyContributorsGetALink(StaffRole role)
    {
        using var admin = await AdminAsync();
        var staff = await StaffTestAccounts.SeedAsync(factory, role);

        using var answer = await admin.PostAsync($"/staff/ai-access/people/{staff.Id}/password-link", null, TestContext.Current.CancellationToken);

        Assert.Equal([AiAccessErrors.ContributorsOnly], await ApiTestClient.ErrorCodesAsync(answer));
    }

    [Fact]
    public async Task ALinkStopsWorkingWhenThePersonBecomesAdmin()
    {
        using var admin = await AdminAsync();
        var person = await ContributorAsync();
        var code = await LinkAsync(admin, person.Id);
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.StaffUsers
            .Where(staff => staff.Id == person.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(staff => staff.Role, StaffRole.Admin), TestContext.Current.CancellationToken));
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);

        using var answer = await ResetAsync(anonymous, code, NewPassword);

        Assert.Equal([AiAccessErrors.LinkNotValid], await ApiTestClient.ErrorCodesAsync(answer));
        using var stillOld = await StaffTestAccounts.SignInAsync(factory, person);
        Assert.Equal("admin", (await AiAccessClient.MeAsync(stillOld)).Role);
    }

    [Fact]
    public async Task AWeakPasswordDoesNotUseUpTheLink()
    {
        using var admin = await AdminAsync();
        var person = await ContributorAsync();
        var code = await LinkAsync(admin, person.Id);
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);

        using var weak = await ResetAsync(anonymous, code, "short");
        using var good = await ResetAsync(anonymous, code, NewPassword);

        Assert.Equal(["weak_password"], await ApiTestClient.ErrorCodesAsync(weak));
        Assert.Equal(HttpStatusCode.NoContent, good.StatusCode);
    }

    private async Task<HttpClient> AdminAsync() =>
        await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));

    private Task<StaffAccount> ContributorAsync() =>
        StaffTestAccounts.SeedAsync(factory, StaffRole.Contributor, AccessState.Approved);

    private static async Task<string> LinkAsync(HttpClient admin, Guid id)
    {
        using var response = await admin.PostAsync($"/staff/ai-access/people/{id}/password-link", null, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await ApiTestClient.ReadAsync<PasswordLinkResponse>(response)).Code;
    }

    private static Task<HttpResponseMessage> ResetAsync(HttpClient client, string? code, string password) =>
        client.PostAsJsonAsync("/staff/password-reset", new { code, password }, TestContext.Current.CancellationToken);
}
