using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Features.Summary;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LessonRecordTests(PostgresApiFactory factory)
{
    private const string Counting = ApiTestClient.PublishedLessonSlug;
    private const string SecondCounting = ApiTestClient.SecondPublishedLessonSlug;

    // Fixed past instant: stays clear of the server's clock and the future-skew clamp.
    private static readonly DateTimeOffset _baseTime = new(2026, 1, 1, 9, 0, 0, TimeSpan.Zero);

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ShowsTimeAndFirstTriesLastPlayedFirst()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.StartedEvent(Counting, _baseTime),
            ApiTestClient.AnsweredEvent(Counting, correct: false, attempt: 1, _baseTime.AddMinutes(1), seconds: 40),
            ApiTestClient.AnsweredEvent(Counting, correct: true, attempt: 2, _baseTime.AddMinutes(2), seconds: 20),
            ApiTestClient.CompletedEvent(Counting, 2, _baseTime.AddMinutes(3)),
            ApiTestClient.StartedEvent(SecondCounting, _baseTime.AddMinutes(9)));

        var record = await ReadRecordAsync(parent, child.Id);

        Assert.Equal(
            [
                new LessonRecordDto(SecondCounting, 1, null, 0, 0, 0, null, _baseTime.AddMinutes(9)),
                new LessonRecordDto(Counting, 1, 60, 1, 0, 2, _baseTime.AddMinutes(3), _baseTime.AddMinutes(3)),
            ],
            record);
    }

    [Fact]
    public async Task ARepeatedSyncCountsOnce()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        object[] events =
        [
            ApiTestClient.StartedEvent(Counting, _baseTime),
            ApiTestClient.AnsweredEvent(Counting, correct: true, attempt: 1, _baseTime, seconds: 30),
        ];

        await ApiTestClient.SyncAsync(parent, child.Id, since: null, events);
        await ApiTestClient.SyncAsync(parent, child.Id, since: null, events);

        var lesson = Assert.Single(await ReadRecordAsync(parent, child.Id));
        Assert.Equal((1, 30, 1, 1), (lesson.Visits, lesson.Seconds, lesson.Questions, lesson.FirstTryCorrect));
    }

    [Fact]
    public async Task DevicesThatSyncAtTheSameMomentAllCount()
    {
        const int devices = 8;
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.SyncAsync(parent, child.Id, since: null, ApiTestClient.StartedEvent(Counting, _baseTime));

        await Task.WhenAll(Enumerable.Range(0, devices).Select(_ => ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.AnsweredEvent(SecondCounting, correct: true, attempt: 1, _baseTime, seconds: 10),
            ApiTestClient.AnsweredEvent(Counting, correct: true, attempt: 1, _baseTime, seconds: 10))));

        var record = await ReadRecordAsync(parent, child.Id);
        Assert.Equal(2, record.Count);
        Assert.All(record, lesson => Assert.Equal((80, devices), (lesson.Seconds, lesson.Questions)));
    }

    [Fact]
    public async Task ABadTimeNeverCostsTheAnswer()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        var synced = await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.AnsweredEvent(Counting, correct: true, attempt: 1, _baseTime, seconds: 25),
            ApiTestClient.AnsweredEvent(Counting, correct: true, attempt: 1, _baseTime, seconds: 301),
            ApiTestClient.AnsweredEvent(Counting, correct: true, attempt: 1, _baseTime, seconds: "long"));

        Assert.Empty(synced.Rejected);
        var lesson = Assert.Single(await ReadRecordAsync(parent, child.Id));
        Assert.Equal((25, 3), (lesson.Seconds, lesson.Questions));
    }

    [Fact]
    public async Task ALinkedDeviceCanSendButNotRead()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.OpenPassAsync(parent, child.Id, DateTimeOffset.UtcNow.AddDays(30));
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);

        using var sent = await device.PostAsJsonAsync(
            "/device/sync",
            new { childId = child.Id, events = new[] { ApiTestClient.AnsweredEvent(Counting, correct: true, attempt: 1, _baseTime, seconds: 15) } },
            Token);
        using var read = await device.GetAsync($"/children/{child.Id}/lesson-record", Token);

        Assert.Equal(HttpStatusCode.OK, sent.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, read.StatusCode);
        Assert.Equal(15, Assert.Single(await ReadRecordAsync(parent, child.Id)).Seconds);
    }

    [Fact]
    public async Task OtherParentsChildIsNotFound()
    {
        using var owner = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(owner, "Mia");
        using var stranger = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await stranger.GetAsync($"/children/{child.Id}/lesson-record", Token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private static async Task<List<LessonRecordDto>> ReadRecordAsync(HttpClient parent, Guid childId)
    {
        using var response = await parent.GetAsync($"/children/{childId}/lesson-record", Token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await ApiTestClient.ReadAsync<List<LessonRecordDto>>(response);
    }
}
