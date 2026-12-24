using System.Text;
using System.Text.Json;

namespace DreamyLearn.Api.Features.Sync;

public static class SyncEventValidator
{
    public const string InvalidType = "invalid_type";
    public const string InvalidVersion = "invalid_version";
    public const string InvalidActivity = "invalid_activity";
    public const string PayloadTooLarge = "payload_too_large";
    public const string InvalidStars = "invalid_stars";
    public const string InvalidTime = "invalid_time";

    public const int MaxActivityIdLength = 100;
    public const int MaxPayloadBytes = 2048;

    private const string StartedType = "started";
    private const string AnsweredType = "answered";
    private const string CompletedType = "completed";
    private const int MaxStars = 3;
    private const int MaxSecondsPerAnswer = 300;
    private const int MaxFutureSkewMinutes = 5;

    private static readonly DateTimeOffset _earliestOccurredAt = new(2024, 1, 1, 0, 0, 0, TimeSpan.Zero);

    public static string? Validate(SyncEvent syncEvent, DateTimeOffset now)
    {
        if (syncEvent.Type is not (StartedType or AnsweredType or CompletedType))
        {
            return InvalidType;
        }

        if (syncEvent.LessonVersion < 1)
        {
            return InvalidVersion;
        }

        if (syncEvent.ActivityId is { Length: > MaxActivityIdLength })
        {
            return InvalidActivity;
        }

        var payload = PayloadOrNull(syncEvent.Payload);
        if (payload is not null && Encoding.UTF8.GetByteCount(payload.Value.GetRawText()) > MaxPayloadBytes)
        {
            return PayloadTooLarge;
        }

        if (syncEvent.Type == CompletedType && !HasValidStars(payload))
        {
            return InvalidStars;
        }

        if (syncEvent.OccurredAt < _earliestOccurredAt)
        {
            return InvalidTime;
        }

        return null;
    }

    public static DateTimeOffset ClampOccurredAt(DateTimeOffset occurredAt, DateTimeOffset now) =>
        occurredAt > now.AddMinutes(MaxFutureSkewMinutes) ? now : occurredAt;

    public static string PayloadJsonOrEmpty(JsonElement? payload) =>
        PayloadOrNull(payload)?.GetRawText() ?? "{}";

    public static int? ReadStars(JsonElement? payload) => ReadNumber(payload, "stars");

    // A bad time is left out and the event still counts: progress is never lost because of a clock.
    public static int? ReadSeconds(JsonElement? payload) =>
        ReadNumber(payload, "seconds") is { } seconds and >= 0 and <= MaxSecondsPerAnswer ? seconds : null;

    public static bool IsFirstTry(JsonElement? payload) => ReadNumber(payload, "attempt") == 1;

    public static bool IsCorrect(JsonElement? payload) => ReadProperty(payload, "correct")?.ValueKind == JsonValueKind.True;

    private static int? ReadNumber(JsonElement? payload, string name) =>
        ReadProperty(payload, name) is { ValueKind: JsonValueKind.Number } number && number.TryGetInt32(out var parsed)
            ? parsed
            : null;

    private static JsonElement? ReadProperty(JsonElement? payload, string name) =>
        PayloadOrNull(payload) is { ValueKind: JsonValueKind.Object } payloadObject && payloadObject.TryGetProperty(name, out var property)
            ? property
            : null;

    private static bool HasValidStars(JsonElement? payload)
    {
        var stars = ReadStars(payload);
        return stars is >= 0 and <= MaxStars;
    }

    private static JsonElement? PayloadOrNull(JsonElement? payload) =>
        payload is { ValueKind: not (JsonValueKind.Null or JsonValueKind.Undefined) } value ? value : null;
}
