using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Features.Summary;
using DreamyLearn.Api.Features.Sync;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class PlayDayTests(PostgresApiFactory factory)
{
    // Fixed past instant: stays clear of the server's clock and the future-skew clamp.
    private static readonly DateTimeOffset _baseTime = new(2026, 1, 1, 9, 0, 0, TimeSpan.Zero);
    private static readonly string _today = DateTimeOffset.UtcNow.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static readonly Guid _tablet = Guid.NewGuid();
    private static readonly Guid _phone = Guid.NewGuid();

    [Fact]
    public async Task DevicesAreAddedUpAndARepeatedSyncIsNot()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 420));
        await SyncAsync(parent, child.Id, _phone, new PlayDay(_today, 300));
        await SyncAsync(parent, child.Id, _phone, new PlayDay(_today, 300));

        Assert.Equal(720, await SecondsAsync(parent, child.Id, _today));
    }

    [Fact]
    public async Task ArtTimeAndDrawingsAreMergedPerDeviceAndAddedUp()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 400, ArtSeconds: 100, Drawings: 1));
        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 400, ArtSeconds: 100, Drawings: 2));
        await SyncAsync(parent, child.Id, _phone, new PlayDay(_today, 300, ArtSeconds: 50, Drawings: 1));

        Assert.Equal(new PlayDayDto(_today, 700, 150, 3), await DayAsync(parent, child.Id, _today));
    }

    [Fact]
    public async Task AnOlderAppDoesNotEraseArtTime()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 400, ArtSeconds: 100, Drawings: 1));

        using var response = await parent.PostAsJsonAsync(
            "/sync",
            new { childId = child.Id, playTime = new { sourceId = _tablet, today = _today, days = new[] { new { date = _today, seconds = 500 } } } },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(new PlayDayDto(_today, 500, 100, 1), await DayAsync(parent, child.Id, _today));
    }

    [Fact]
    public async Task LowerSecondsDoNotReplace()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 900));
        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 300));

        Assert.Equal(900, await SecondsAsync(parent, child.Id, _today));
    }

    [Fact]
    public async Task DaysPlayedOfflineArriveLater()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        await SyncAsync(parent, child.Id, _tablet, new PlayDay(DaysAgo(2), 60), new PlayDay(DaysAgo(1), 120), new PlayDay(_today, 180));

        Assert.Equal(60, await SecondsAsync(parent, child.Id, DaysAgo(2)));
        Assert.Equal(120, await SecondsAsync(parent, child.Id, DaysAgo(1)));
        Assert.Equal(180, await SecondsAsync(parent, child.Id, _today));
    }

    [Fact]
    public async Task AnImpossibleDayIsSkippedAndTheRestIsSaved()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        using var response = await PostAsync(
            parent,
            child.Id,
            new PlayTime(_tablet, "2031-05-05", [new PlayDay("2031-05-05", 60), new PlayDay(_today, 86401), new PlayDay(DaysAgo(1), 90)]),
            ApiTestClient.StartedEvent(ApiTestClient.PublishedLessonSlug, _baseTime));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var (days, events) = await ApiTestClient.QueryDatabaseAsync(factory, async db => (
            await db.ChildPlayDays.Where(entry => entry.ChildId == child.Id).ToListAsync(),
            await db.ProgressEvents.CountAsync(progressEvent => progressEvent.ChildId == child.Id)));
        Assert.Equal(90, Assert.Single(days).Seconds);
        Assert.Equal(1, events);
    }

    [Fact]
    public async Task MoreThan31DaysAreRefused()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        PlayTime DaysOf(int count) => new(_tablet, _today, Enumerable.Range(0, count).Select(ago => new PlayDay(DaysAgo(ago), 60)).ToList());

        using var allowed = await PostAsync(parent, child.Id, DaysOf(31));
        using var refused = await PostAsync(parent, child.Id, DaysOf(32));

        Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);
        Assert.Equal(["too_many_play_days"], await ApiTestClient.ErrorCodesAsync(refused));
    }

    [Fact]
    public async Task ADeviceLearnsWhatWasPlayedElsewhere()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        var first = await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 420), new PlayDay(DaysAgo(1), 999));
        var second = await SyncAsync(parent, child.Id, _phone, new PlayDay(_today, 300));
        var withoutPlayTime = await ApiTestClient.SyncAsync(parent, child.Id, since: null);

        Assert.Equal(new PlayedElsewhere(_today, 0), first.PlayedElsewhere);
        Assert.Equal(new PlayedElsewhere(_today, 420), second.PlayedElsewhere);
        Assert.Equal(720, withoutPlayTime.PlayedElsewhere.Seconds);
    }

    [Fact]
    public async Task NewSourcesBeyondTheLimitAreIgnoredButKnownOnesStillCount()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 10));
        for (var source = 0; source < 20; source++)
        {
            await SyncAsync(parent, child.Id, Guid.NewGuid(), new PlayDay(_today, 10));
        }

        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 50));

        Assert.Equal(240, await SecondsAsync(parent, child.Id, _today));
    }

    [Fact]
    public async Task PlayDayIsDeletedWithTheChild()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await SyncAsync(parent, child.Id, _tablet, new PlayDay(_today, 120));

        using var response = await parent.DeleteAsync($"/children/{child.Id}", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var remaining = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ChildPlayDays.CountAsync(entry => entry.ChildId == child.Id));
        Assert.Equal(0, remaining);
    }

    private static string DaysAgo(int days) => PlayDayRules.Format(PlayDayRules.ParseDay(_today)!.Value.AddDays(-days));

    private static async Task<int> SecondsAsync(HttpClient parent, Guid childId, string date) =>
        (await DayAsync(parent, childId, date)).Seconds;

    private static async Task<PlayDayDto> DayAsync(HttpClient parent, Guid childId, string date)
    {
        using var response = await parent.GetAsync($"/children/{childId}/summary?today={_today}", TestContext.Current.CancellationToken);
        return (await ApiTestClient.ReadAsync<SummaryResponse>(response)).PlayDays.Single(day => day.Date == date);
    }

    private static async Task<SyncResponse> SyncAsync(HttpClient client, Guid childId, Guid sourceId, params PlayDay[] days)
    {
        using var response = await PostAsync(client, childId, new PlayTime(sourceId, _today, days));
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await ApiTestClient.ReadAsync<SyncResponse>(response);
    }

    private static Task<HttpResponseMessage> PostAsync(HttpClient client, Guid childId, PlayTime playTime, params object[] events) =>
        client.PostAsJsonAsync("/sync", new { childId, events, playTime }, TestContext.Current.CancellationToken);
}
