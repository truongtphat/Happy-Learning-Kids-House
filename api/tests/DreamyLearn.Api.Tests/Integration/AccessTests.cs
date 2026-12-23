using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Features.Access;
using DreamyLearn.Api.Features.Account;
using DreamyLearn.Api.Features.Sync;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AccessTests(PostgresApiFactory factory)
{
    private static readonly DateTimeOffset _nextMonth = DateTimeOffset.UtcNow.AddDays(30);

    [Fact]
    public async Task OpensRenewsAndEnds()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        Assert.Equal(new AccessPassResponse(null, false, false), await GetPassAsync(parent, child.Id));

        Assert.True((await ApiTestClient.OpenPassAsync(parent, child.Id, _nextMonth)).Active);
        // A shorter pass replaces a longer one.
        var tomorrow = DateTimeOffset.UtcNow.AddDays(1);
        await ApiTestClient.OpenPassAsync(parent, child.Id, tomorrow);
        Assert.True(IsClose(tomorrow, (await GetPassAsync(parent, child.Id)).EndsAt));

        using var ended = await parent.DeleteAsync($"/children/{child.Id}/pass", Token);
        Assert.Equal(HttpStatusCode.NoContent, ended.StatusCode);
        Assert.False((await GetPassAsync(parent, child.Id)).Active);
    }

    [Fact]
    public async Task OpeningNeedsThePasswordAndAValidEnd()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var path = $"/children/{child.Id}/pass";

        using var wrong = await parent.PutAsJsonAsync(path, new { endsAt = _nextMonth, password = "wrong-horse" }, Token);
        using var missing = await parent.PutAsJsonAsync(path, new { endsAt = _nextMonth }, Token);
        using var tooLong = await parent.PutAsJsonAsync(path, new { endsAt = DateTimeOffset.UtcNow.AddDays(400), password = ApiTestClient.Password }, Token);

        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal(["missing_credentials"], await ApiTestClient.ErrorCodesAsync(missing));
        Assert.Equal(["invalid_pass_end"], await ApiTestClient.ErrorCodesAsync(tooLong));
        Assert.Equal(0, await ApiTestClient.QueryDatabaseAsync(factory, db => db.AccessPasses.CountAsync(pass => pass.ChildId == child.Id)));
    }

    [Fact]
    public async Task PasswordTriesAreCountedPerAccountNotPerAddress()
    {
        using var strict = factory.WithWebHostBuilder(builder => builder.UseSetting("RateLimiting:AuthPermitPerMinute", "3"));
        using var parent = await ApiTestClient.RegisterAsync(strict, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var neighbour = await ApiTestClient.RegisterAsync(strict, ApiTestClient.NewEmail());
        var neighbourChild = await ApiTestClient.CreateChildAsync(neighbour, "Leo");

        for (var attempt = 0; attempt < 3; attempt++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, await TryWrongPasswordAsync(parent, child.Id));
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, await TryWrongPasswordAsync(parent, child.Id));
        Assert.Equal(HttpStatusCode.Unauthorized, await TryWrongPasswordAsync(neighbour, neighbourChild.Id));
    }

    private static async Task<HttpStatusCode> TryWrongPasswordAsync(HttpClient client, Guid childId)
    {
        using var response = await client.PutAsJsonAsync($"/children/{childId}/pass", new { endsAt = _nextMonth, password = "wrong-horse" }, Token);
        return response.StatusCode;
    }

    [Fact]
    public async Task AnotherParentGetsNotFoundEverywhere()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        var deviceId = Assert.Single(await ListDevicesAsync(parent, child.Id)).Id;
        using var stranger = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var strangerChild = await ApiTestClient.CreateChildAsync(stranger, "Leo");
        var body = JsonContent.Create(new { endsAt = _nextMonth, password = ApiTestClient.Password });

        var responses = new[]
        {
            await stranger.GetAsync($"/children/{child.Id}/pass", Token),
            await stranger.PutAsync($"/children/{child.Id}/pass", body, Token),
            await stranger.DeleteAsync($"/children/{child.Id}/pass", Token),
            await stranger.PostAsync($"/children/{child.Id}/link-codes", null, Token),
            await stranger.GetAsync($"/children/{child.Id}/devices", Token),
            await stranger.DeleteAsync($"/children/{child.Id}/devices/{deviceId}", Token),
            await stranger.DeleteAsync($"/children/{strangerChild.Id}/devices/{deviceId}", Token),
        };

        Assert.All(responses, response => Assert.Equal(HttpStatusCode.NotFound, response.StatusCode));
        Assert.Single(await ListDevicesAsync(parent, child.Id));
    }

    [Fact]
    public async Task ALinkCodeWorksOnceAndOnlyTheNewestOne()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var older = await ApiTestClient.CreateLinkCodeAsync(parent, child.Id);
        var newest = await ApiTestClient.CreateLinkCodeAsync(parent, child.Id);

        Assert.Equal(HttpStatusCode.BadRequest, await LinkAsync(older));
        Assert.Equal(HttpStatusCode.Created, await LinkAsync(newest));
        Assert.Equal(HttpStatusCode.BadRequest, await LinkAsync(newest));
    }

    [Fact]
    public async Task AnExpiredLinkCodeIsRefusedAndCodesAreStoredHashed()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var code = await ApiTestClient.CreateLinkCodeAsync(parent, child.Id);
        Assert.False(await ApiTestClient.QueryDatabaseAsync(factory, db => db.DeviceLinkCodes.AnyAsync(entry => entry.CodeHash == code)));
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.DeviceLinkCodes
            .Where(entry => entry.ChildId == child.Id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(entry => entry.ExpiresAt, DateTimeOffset.UtcNow.AddSeconds(-1))));

        Assert.Equal(HttpStatusCode.BadRequest, await LinkAsync(code));
    }

    [Fact]
    public async Task ALinkedDeviceSyncsOnlyItsChildAndReachesNothingElse()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var sibling = await ApiTestClient.CreateChildAsync(parent, "Leo");
        await ApiTestClient.OpenPassAsync(parent, child.Id, _nextMonth);
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);

        using var synced = await SyncDeviceAsync(device, child.Id);
        using var siblingSync = await SyncDeviceAsync(device, sibling.Id);
        using var export = await device.GetAsync("/account/export", Token);
        using var children = await device.GetAsync("/children", Token);
        using var renew = await device.PutAsJsonAsync($"/children/{child.Id}/pass", new { endsAt = _nextMonth, password = ApiTestClient.Password }, Token);

        Assert.Equal(HttpStatusCode.OK, synced.StatusCode);
        var access = (await ApiTestClient.ReadAsync<SyncResponse>(synced)).Access;
        Assert.True(IsClose(_nextMonth, access.EndsAt));
        Assert.Null(access.GrownUpPinHash);
        Assert.Equal(HttpStatusCode.NotFound, siblingSync.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, export.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, children.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, renew.StatusCode);
    }

    [Fact]
    public async Task ALinkedDeviceLearnsWhatItsChildPlayedElsewhere()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var sibling = await ApiTestClient.CreateChildAsync(parent, "Leo");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        var today = PlayDayRules.Format(DateOnly.FromDateTime(DateTime.UtcNow));
        object Body(Guid childId, int seconds) =>
            new { childId, playTime = new PlayTime(Guid.NewGuid(), today, [new PlayDay(today, seconds)]) };
        using var ownSync = await parent.PostAsJsonAsync("/sync", Body(child.Id, 600), Token);
        using var siblingSync = await parent.PostAsJsonAsync("/sync", Body(sibling.Id, 999), Token);

        using var response = await device.PostAsJsonAsync("/device/sync", Body(child.Id, 60), Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(new PlayedElsewhere(today, 600), (await ApiTestClient.ReadAsync<SyncResponse>(response)).PlayedElsewhere);
    }

    [Fact]
    public async Task TellsADisconnectedDeviceApartFromAnUnknownOne()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        var linked = Assert.Single(await ListDevicesAsync(parent, child.Id));
        Assert.Equal("tablet", linked.DeviceKind);
        using var disconnected = await parent.DeleteAsync($"/children/{child.Id}/devices/{linked.Id}", Token);
        using var unknown = ApiTestClient.CreateAnonymousClient(factory);

        using var afterDisconnect = await SyncDeviceAsync(device, child.Id);
        using var withoutCookie = await SyncDeviceAsync(unknown, child.Id);

        Assert.Equal(HttpStatusCode.NoContent, disconnected.StatusCode);
        Assert.Equal(["device_unlinked"], await ApiTestClient.ErrorCodesAsync(afterDisconnect));
        Assert.Equal(["device_unknown"], await ApiTestClient.ErrorCodesAsync(withoutCookie));
    }

    [Fact]
    public async Task LinkingADeviceAgainReplacesItsLink()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        var code = await ApiTestClient.CreateLinkCodeAsync(parent, child.Id);

        using var again = await device.PostAsJsonAsync("/device/link", new { code, deviceKind = "phone" }, Token);

        Assert.Equal(HttpStatusCode.Created, again.StatusCode);
        Assert.Equal("phone", Assert.Single(await ListDevicesAsync(parent, child.Id)).DeviceKind);
    }

    [Fact]
    public async Task SavesADeviceRenewalOnceAndShowsItToTheParent()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        var createdAt = DateTimeOffset.UtcNow.AddHours(-2);
        var renewal = new { id = Guid.NewGuid(), createdAt, endsAt = createdAt.AddDays(7) };

        using var first = await SyncDeviceAsync(device, child.Id, renewal);
        using var retry = await SyncDeviceAsync(device, child.Id, renewal);

        Assert.True(IsClose(renewal.endsAt, (await ApiTestClient.ReadAsync<SyncResponse>(retry)).Access.EndsAt));
        var pass = await GetPassAsync(parent, child.Id);
        Assert.True(pass is { Active: true, RenewedOnDevice: true });
        Assert.Equal(1, await ApiTestClient.QueryDatabaseAsync(factory, db => db.AccessPasses.CountAsync(entry => entry.ChildId == child.Id)));
    }

    [Fact]
    public async Task EndingAccessWinsOverAnEarlierOfflineRenewal()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.OpenPassAsync(parent, child.Id, _nextMonth);
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        var renewedAt = DateTimeOffset.UtcNow.AddSeconds(-5);
        using var ended = await parent.DeleteAsync($"/children/{child.Id}/pass", Token);

        using var synced = await SyncDeviceAsync(device, child.Id, new { id = Guid.NewGuid(), createdAt = renewedAt, endsAt = renewedAt.AddDays(3) });

        Assert.Null((await ApiTestClient.ReadAsync<SyncResponse>(synced)).Access.EndsAt);
    }

    [Fact]
    public async Task GrownUpPinNeedsThePasswordAndReachesTheDeviceOnlyAsAHash()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        const string path = "/account/grown-up-pin";

        using var wrong = await parent.PutAsJsonAsync(path, new { pin = "493817", password = "wrong-horse" }, Token);
        using var weak = await parent.PutAsJsonAsync(path, new { pin = "111111", password = ApiTestClient.Password }, Token);
        Assert.False((await parent.GetFromJsonAsync<GrownUpPinResponse>(path, Token))!.IsSet);
        using var saved = await parent.PutAsJsonAsync(path, new { pin = "493817", password = ApiTestClient.Password }, Token);
        using var synced = await SyncDeviceAsync(device, child.Id);

        Assert.Equal(HttpStatusCode.Unauthorized, wrong.StatusCode);
        Assert.Equal(["invalid_grown_up_pin"], await ApiTestClient.ErrorCodesAsync(weak));
        Assert.Equal(HttpStatusCode.NoContent, saved.StatusCode);
        Assert.True((await parent.GetFromJsonAsync<GrownUpPinResponse>(path, Token))!.IsSet);
        var hash = (await ApiTestClient.ReadAsync<SyncResponse>(synced)).Access.GrownUpPinHash;
        Assert.StartsWith("pbkdf2-sha256$", hash, StringComparison.Ordinal);
        Assert.DoesNotContain("493817", hash, StringComparison.Ordinal);
    }

    [Fact]
    public async Task PassesAndDevicesAreInTheDownload()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.OpenPassAsync(parent, child.Id, _nextMonth);
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);

        var export = (await parent.GetFromJsonAsync<AccountExport>("/account/export", Token))!;

        var exported = Assert.Single(export.Children);
        Assert.False(Assert.Single(exported.AccessPasses).RenewedOnDevice);
        Assert.Equal("tablet", Assert.Single(exported.Devices).DeviceKind);
    }

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    // PostgreSQL keeps microseconds, .NET keeps 100 ns ticks.
    private static bool IsClose(DateTimeOffset expected, DateTimeOffset? actual) =>
        actual is { } value && (value - expected).Duration() < TimeSpan.FromMilliseconds(1);

    private static async Task<AccessPassResponse> GetPassAsync(HttpClient parent, Guid childId) =>
        (await parent.GetFromJsonAsync<AccessPassResponse>($"/children/{childId}/pass", Token))!;

    private static async Task<List<LinkedDeviceResponse>> ListDevicesAsync(HttpClient parent, Guid childId) =>
        (await parent.GetFromJsonAsync<List<LinkedDeviceResponse>>($"/children/{childId}/devices", Token))!;

    private static Task<HttpResponseMessage> SyncDeviceAsync(HttpClient device, Guid childId, params object[] renewals) =>
        device.PostAsJsonAsync("/device/sync", new { childId, renewals }, Token);

    private async Task<HttpStatusCode> LinkAsync(string code)
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory);
        using var response = await client.PostAsJsonAsync("/device/link", new { code, deviceKind = "phone" }, Token);
        return response.StatusCode;
    }
}
