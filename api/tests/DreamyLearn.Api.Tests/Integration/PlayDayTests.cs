using System.Globalization;
using System.Net;
using System.Net.Http.Json;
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

    [Fact]
    public async Task StoresPlayDayOnSync()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        await PostSyncAsync(parent, child.Id, new PlayDay(_today, 420));

        var stored = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ChildPlayDays.Where(entry => entry.ChildId == child.Id).ToListAsync());
        var row = Assert.Single(stored);
        Assert.Equal(420, row.Seconds);
    }

    [Fact]
    public async Task LowerSecondsDoNotReplace()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        await PostSyncAsync(parent, child.Id, new PlayDay(_today, 900));
        await PostSyncAsync(parent, child.Id, new PlayDay(_today, 300));

        var row = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ChildPlayDays.SingleAsync(entry => entry.ChildId == child.Id));
        Assert.Equal(900, row.Seconds);
    }

    [Fact]
    public async Task InvalidPlayDayReturns400AndStoresNothing()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        using var response = await parent.PostAsJsonAsync(
            "/sync",
            new
            {
                childId = child.Id,
                since = (string?)null,
                events = new[] { ApiTestClient.StartedEvent(ApiTestClient.PublishedLessonSlug, _baseTime) },
                playDay = new { date = _today, seconds = 86401 },
            },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["invalid_play_day"], await ApiTestClient.ErrorCodesAsync(response));

        var storedEvents = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ProgressEvents.CountAsync(progressEvent => progressEvent.ChildId == child.Id));
        Assert.Equal(0, storedEvents);
    }

    [Fact]
    public async Task PlayDayIsDeletedWithTheChild()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await PostSyncAsync(parent, child.Id, new PlayDay(_today, 120));

        using var response = await parent.DeleteAsync($"/children/{child.Id}", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        var remaining = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ChildPlayDays.CountAsync(entry => entry.ChildId == child.Id));
        Assert.Equal(0, remaining);
    }

    private static async Task PostSyncAsync(HttpClient client, Guid childId, PlayDay playDay)
    {
        using var response = await client.PostAsJsonAsync(
            "/sync",
            new { childId, since = (string?)null, events = Array.Empty<object>(), playDay },
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
