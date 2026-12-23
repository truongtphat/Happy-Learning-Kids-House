using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Security;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class RefreshRaceTests(PostgresApiFactory factory)
{
    private const string GraceSetting = "Jwt:RefreshReuseGraceSeconds";
    private const string GraceSeconds = "10";

    public static TheoryData<AccountKind> Kinds => [AccountKind.Parent, AccountKind.Staff];

    [Theory]
    [MemberData(nameof(Kinds))]
    public async Task OnlyOneOfManyRefreshesAtOnceGetsANewToken(AccountKind kind)
    {
        using var app = WithGrace();
        using var client = ApiTestClient.CreateAnonymousClient(app, handleCookies: false);
        var token = await SignInAsync(client, kind);

        var answers = await Attack.AtOnceAsync(() => RefreshAsync(client, kind, token));

        Assert.Single(answers, HttpStatusCode.OK);
        Assert.All(answers.Where(answer => answer != HttpStatusCode.OK), answer => Assert.Equal(HttpStatusCode.Unauthorized, answer));
    }

    [Theory]
    [MemberData(nameof(Kinds))]
    public async Task ASecondTabRightAfterTheFirstIsRefusedButTheSessionGoesOn(AccountKind kind)
    {
        using var app = WithGrace();
        using var client = ApiTestClient.CreateAnonymousClient(app, handleCookies: false);
        var token = await SignInAsync(client, kind);
        using var firstTab = await RefreshAsync(client, kind, token);
        var newToken = TokenFrom(firstTab, kind);

        using var secondTab = await RefreshAsync(client, kind, token);
        Assert.Equal(HttpStatusCode.Unauthorized, secondTab.StatusCode);
        Assert.Equal(["refresh_superseded"], await ApiTestClient.ErrorCodesAsync(secondTab));

        using var next = await RefreshAsync(client, kind, newToken);
        Assert.Equal(HttpStatusCode.OK, next.StatusCode);
    }

    [Theory]
    [MemberData(nameof(Kinds))]
    public async Task ACopyUsedLaterEndsTheSession(AccountKind kind)
    {
        using var app = WithGrace();
        using var client = ApiTestClient.CreateAnonymousClient(app, handleCookies: false);
        var token = await SignInAsync(client, kind);
        using var owner = await RefreshAsync(client, kind, token);
        var newToken = TokenFrom(owner, kind);
        await ApiTestClient.QueryDatabaseAsync(app, db => db.RefreshTokens
            .Where(stored => stored.UsedAt != null && stored.RevokedAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(stored => stored.UsedAt, stored => stored.UsedAt!.Value.AddSeconds(-11)), TestContext.Current.CancellationToken));

        using var thief = await RefreshAsync(client, kind, token);
        using var ownerAfterwards = await RefreshAsync(client, kind, newToken);

        Assert.Equal(HttpStatusCode.Unauthorized, thief.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, ownerAfterwards.StatusCode);
    }

    private WebApplicationFactory<Program> WithGrace() =>
        factory.WithWebHostBuilder(builder => builder.UseSetting(GraceSetting, GraceSeconds));

    private async Task<string> SignInAsync(HttpClient client, AccountKind kind)
    {
        if (kind == AccountKind.Staff)
        {
            var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
            using var login = await StaffTestAccounts.LoginAsync(client, staff.Email, StaffTestAccounts.Password);
            return StaffTestAccounts.StaffRefreshTokenFrom(login);
        }

        using var register = await client.PostAsJsonAsync("/auth/register", ApiTestClient.RegisterBody(ApiTestClient.NewEmail()), TestContext.Current.CancellationToken);
        return ApiTestClient.RefreshTokenFrom(register);
    }

    private static Task<HttpResponseMessage> RefreshAsync(HttpClient client, AccountKind kind, string token) =>
        kind == AccountKind.Staff
            ? StaffTestAccounts.PostWithStaffRefreshCookieAsync(client, "/staff/refresh", token)
            : ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", token);

    private static string TokenFrom(HttpResponseMessage response, AccountKind kind) =>
        kind == AccountKind.Staff ? StaffTestAccounts.StaffRefreshTokenFrom(response) : ApiTestClient.RefreshTokenFrom(response);
}
