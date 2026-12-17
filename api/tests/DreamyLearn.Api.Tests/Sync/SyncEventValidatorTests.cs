using System.Text.Json;
using DreamyLearn.Api.Features.Sync;

namespace DreamyLearn.Api.Tests.Sync;

public sealed class SyncEventValidatorTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 17, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void AcceptsAValidCompletedEvent()
    {
        var syncEvent = CompletedEvent(Json("""{"stars":2}"""), _now);

        Assert.Null(SyncEventValidator.Validate(syncEvent, _now));
    }

    [Fact]
    public void RejectsUnknownType()
    {
        var syncEvent = Event("finished", null, _now);

        Assert.Equal(SyncEventValidator.InvalidType, SyncEventValidator.Validate(syncEvent, _now));
    }

    [Fact]
    public void RejectsCompletedWithoutStarsOrOutOfRange()
    {
        Assert.Equal(SyncEventValidator.InvalidStars, Validate(CompletedEvent(Json("{}"), _now)));
        Assert.Equal(SyncEventValidator.InvalidStars, Validate(CompletedEvent(Json("""{"stars":-1}"""), _now)));
        Assert.Equal(SyncEventValidator.InvalidStars, Validate(CompletedEvent(Json("""{"stars":4}"""), _now)));
        Assert.Equal(SyncEventValidator.InvalidStars, Validate(CompletedEvent(Json("""{"stars":"3"}"""), _now)));
    }

    [Fact]
    public void AcceptsZeroAndThreeStars()
    {
        Assert.Null(Validate(CompletedEvent(Json("""{"stars":0}"""), _now)));
        Assert.Null(Validate(CompletedEvent(Json("""{"stars":3}"""), _now)));
    }

    [Fact]
    public void RejectsOversizedPayload()
    {
        var padding = new string('x', SyncEventValidator.MaxPayloadBytes);
        var syncEvent = Event("answered", Json($$"""{"text":"{{padding}}"}"""), _now);

        Assert.Equal(SyncEventValidator.PayloadTooLarge, Validate(syncEvent));
    }

    [Fact]
    public void ClampsFutureTimeButRejectsAncientTime()
    {
        var futureEvent = Event("started", null, _now.AddHours(1));
        var ancientEvent = Event("started", null, new DateTimeOffset(2023, 12, 31, 0, 0, 0, TimeSpan.Zero));

        Assert.Null(Validate(futureEvent));
        Assert.Equal(_now, SyncEventValidator.ClampOccurredAt(futureEvent.OccurredAt, _now));
        Assert.Equal(SyncEventValidator.InvalidTime, Validate(ancientEvent));
    }

    private static string? Validate(SyncEvent syncEvent) => SyncEventValidator.Validate(syncEvent, _now);

    private static JsonElement Json(string raw) => JsonDocument.Parse(raw).RootElement.Clone();

    private static SyncEvent CompletedEvent(JsonElement? payload, DateTimeOffset occurredAt) =>
        Event("completed", payload, occurredAt);

    private static SyncEvent Event(string type, JsonElement? payload, DateTimeOffset occurredAt) => new(
        Guid.NewGuid(),
        "counting-to-ten",
        1,
        "activity-1",
        type,
        payload,
        occurredAt);
}
