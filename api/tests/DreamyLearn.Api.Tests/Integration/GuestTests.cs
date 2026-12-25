using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class GuestTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task TheKeyIsShownOnceAndStoredAsAHash()
    {
        using var admin = await AdminAsync();
        var guest = await AiAccessClient.AddGuestAsync(admin);

        var list = await admin.GetStringAsync("/staff/ai-access/guests", TestContext.Current.CancellationToken);
        var storedHash = await ApiTestClient.QueryDatabaseAsync(factory, db => db.GuestKeys
            .Where(key => key.StaffId == guest.Id)
            .Select(key => key.Hash)
            .SingleAsync(TestContext.Current.CancellationToken));

        Assert.Contains(guest.Id.ToString(), list, StringComparison.Ordinal);
        Assert.DoesNotContain(guest.Key, list, StringComparison.Ordinal);
        Assert.DoesNotContain(storedHash, list, StringComparison.Ordinal);
        Assert.Equal(GuestKeyRules.HashOf(guest.Key), storedHash);
    }

    [Fact]
    public async Task AWorkingKeySaysWhoTheGuestIsAndNotesTheUseOnceAMinute()
    {
        using var admin = await AdminAsync();
        var guest = await AiAccessClient.AddGuestAsync(admin);

        var result = await UseKeyAsync(guest.Key);
        var firstUse = await LastUseAsync(guest.Id);
        await UseKeyAsync(guest.Key);

        Assert.Equal(guest.Id, result.Principal!.GetStaffId());
        Assert.Equal(StaffRole.Guest, result.Principal!.GetStaffRole());
        Assert.NotNull(firstUse);
        Assert.Equal(firstUse, await LastUseAsync(guest.Id));
    }

    [Fact]
    [Trait(Attack.Number, "A6")]
    public async Task AKeyWorksAtItsOwnAddressOnly()
    {
        using var admin = await AdminAsync();
        var guest = await AiAccessClient.AddGuestAsync(admin);

        Assert.True((await UseKeyAsync(guest.Key)).Succeeded);
        foreach (var address in new[] { "/mcp", "/mcp/guest/more", "/staff/me", "/children" })
        {
            Assert.False((await UseKeyAsync(guest.Key, address)).Succeeded, address);
        }

        var changed = guest.Key[..^1] + (guest.Key[^1] == 'A' ? 'B' : 'A');
        Assert.False((await UseKeyAsync(changed)).Succeeded);
        Assert.False((await UseKeyAsync(GuestKeyRules.HashOf(guest.Key)!)).Succeeded);
        Assert.False((await UseKeyAsync(GuestKeyRules.Create())).Succeeded);
    }

    [Fact]
    [Trait(Attack.Number, "A6")]
    public async Task AnEndedExpiredOrSwitchedOffKeyIsRefusedAtTheNextCall()
    {
        using var admin = await AdminAsync();
        var ended = await AiAccessClient.AddGuestAsync(admin);
        var expired = await AiAccessClient.AddGuestAsync(admin);
        var switchedOff = await AiAccessClient.AddGuestAsync(admin);
        Assert.True((await UseKeyAsync(ended.Key)).Succeeded);

        for (var time = 0; time < 2; time++)
        {
            using var answer = await admin.DeleteAsync($"/staff/ai-access/guests/{ended.Id}", TestContext.Current.CancellationToken);
            Assert.Equal(HttpStatusCode.NoContent, answer.StatusCode);
        }

        await ApiTestClient.QueryDatabaseAsync(factory, db => db.GuestKeys
            .Where(key => key.StaffId == expired.Id)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(key => key.ExpiresAt, DateTimeOffset.UtcNow.AddSeconds(-1)),
                TestContext.Current.CancellationToken));

        Assert.False((await UseKeyAsync(ended.Key)).Succeeded);
        Assert.False((await UseKeyAsync(expired.Key)).Succeeded);
        Assert.True((await UseKeyAsync(switchedOff.Key)).Succeeded);
        await AiAccessClient.SetAsync(admin, accessOn: false, requestsOn: false);
        Assert.False((await UseKeyAsync(switchedOff.Key)).Succeeded);
    }

    [Fact]
    public async Task AGuestCannotSignIn()
    {
        using var admin = await AdminAsync();
        var guest = await AiAccessClient.AddGuestAsync(admin);
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);

        foreach (var email in new[] { "guest", guest.Id.ToString(), $"{guest.Id}@example.com" })
        {
            using var answer = await StaffTestAccounts.LoginAsync(anonymous, email, guest.Key);
            Assert.False(answer.IsSuccessStatusCode);
        }

        using var link = await admin.PostAsync($"/staff/ai-access/people/{guest.Id}/password-link", null, TestContext.Current.CancellationToken);
        Assert.Equal([AiAccessErrors.ContributorsOnly], await ApiTestClient.ErrorCodesAsync(link));
    }

    [Theory]
    [InlineData("", 7, true, AiAccessErrors.InvalidName)]
    [InlineData("Guest", 365, true, AiAccessErrors.InvalidDuration)]
    [InlineData("Guest", null, true, AiAccessErrors.InvalidDuration)]
    [InlineData("Guest", 7, false, AiAccessErrors.TermsRequired)]
    public async Task AGuestNeedsANameAnEndAndTheTerms(string name, int? days, bool acceptedTerms, string expected)
    {
        using var admin = await AdminAsync();

        using var answer = await admin.PostAsJsonAsync(
            "/staff/ai-access/guests",
            new { name, areas = new[] { AiAreas.Scenes }, days, acceptedTerms },
            TestContext.Current.CancellationToken);

        Assert.Equal([expected], await ApiTestClient.ErrorCodesAsync(answer));
    }

    private async Task<HttpClient> AdminAsync()
    {
        var admin = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));
        await AiAccessClient.SetAsync(admin, accessOn: true, requestsOn: false);
        return admin;
    }

    // The address itself comes with M16-04; until then the sign-in is asked directly.
    private async Task<AuthenticateResult> UseKeyAsync(string key, string address = GuestKeyAuthentication.Address)
    {
        await using var scope = factory.Services.CreateAsyncScope();
        var context = new DefaultHttpContext { RequestServices = scope.ServiceProvider };
        context.Request.Path = address;
        context.Request.Headers.Authorization = $"Bearer {key}";
        return await context.AuthenticateAsync(GuestKeyAuthentication.SchemeName);
    }

    private Task<DateTimeOffset?> LastUseAsync(Guid staffId) =>
        ApiTestClient.QueryDatabaseAsync(factory, db => db.GuestKeys
            .Where(key => key.StaffId == staffId)
            .Select(key => key.LastUsedAt)
            .SingleAsync(TestContext.Current.CancellationToken));
}
