using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Features.Paths;
using DreamyLearn.Api.Features.Sync;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("filled database")]
public sealed class QueryCountTests(FilledDatabase database)
{
    private const int MostQueriesPerSync = 20;
    private const int MostEventsPerSync = 200;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ASyncNeedsAsFewQueriesForManyEventsAsForOne()
    {
        var forOne = await QueriesOfOneSyncAsync(events: 1);
        var forMany = await QueriesOfOneSyncAsync(MostEventsPerSync);

        Assert.InRange(forOne, 1, MostQueriesPerSync);
        Assert.Equal(forOne, forMany);
    }

    private async Task<int> QueriesOfOneSyncAsync(int events)
    {
        using var parent = await ApiTestClient.RegisterAsync(database.App, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var created = await parent.PostAsJsonAsync("/paths", new PathRequest("Weekend", [ApiTestClient.PublishedLessonSlug]), Token);
        var path = await ApiTestClient.ReadAsync<PathResponse>(created);
        using var given = await parent.PutAsJsonAsync($"/children/{child.Id}/path", new GivePathRequest(path.Id), Token);
        var now = DateTimeOffset.UtcNow;
        var today = now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        var body = new
        {
            childId = child.Id,
            events = Enumerable.Range(1, events).Select(n => ApiTestClient.CompletedEvent($"filled-{n}", 3, now.AddMinutes(-n))).ToArray(),
            playTime = new { sourceId = Guid.NewGuid(), today, days = new[] { new { date = today, seconds = 300 } } },
        };
        database.Recorder.Clear();

        using var response = await parent.PostAsJsonAsync("/sync", body, Token);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var synced = await ApiTestClient.ReadAsync<SyncResponse>(response);
        Assert.Empty(synced.Rejected);
        return database.Recorder.Queries.Count;
    }
}
