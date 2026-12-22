using System.Text.Json;
using DreamyLearn.Api.Features.Access;

namespace DreamyLearn.Api.Features.Sync;

public sealed record SyncRequest(
    Guid ChildId,
    string? Since,
    IReadOnlyList<SyncEvent>? Events,
    PlayDay? PlayDay = null,
    IReadOnlyList<DeviceRenewal>? Renewals = null);

public sealed record PlayDay(string? Date, int Seconds);

public sealed record SyncEvent(
    Guid Id,
    string LessonId,
    int LessonVersion,
    string? ActivityId,
    string Type,
    JsonElement? Payload,
    DateTimeOffset OccurredAt);

public sealed record SyncResponse(
    string Cursor,
    IReadOnlyList<LessonProgressDto> LessonProgress,
    IReadOnlyList<ChildRewardDto> Rewards,
    IReadOnlyList<RejectedEvent> Rejected,
    ChildAccess Access);

public sealed record LessonProgressDto(string LessonId, int BestStars, DateTimeOffset? CompletedAt, int Attempts);

public sealed record ChildRewardDto(string RewardSlug, DateTimeOffset EarnedAt);

public sealed record RejectedEvent(Guid Id, string Reason);
