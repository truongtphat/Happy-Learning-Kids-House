using System.Text.Json;
using DreamyLearn.Api.Features.Access;
using DreamyLearn.Api.Features.Paths;

namespace DreamyLearn.Api.Features.Sync;

public sealed record SyncRequest(
    Guid ChildId,
    string? Since,
    IReadOnlyList<SyncEvent>? Events,
    PlayTime? PlayTime = null,
    IReadOnlyList<DeviceRenewal>? Renewals = null);

// SourceId is the random number of this child on this device; Today is the device's own date.
public sealed record PlayTime(Guid SourceId, string? Today, IReadOnlyList<PlayDay>? Days);

public sealed record PlayDay(string? Date, int Seconds, int ArtSeconds = 0, int Drawings = 0);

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
    ChildAccess Access,
    PlayedElsewhere PlayedElsewhere,
    ChildPathDto? Path);

// Time on the child's other devices on the caller's own date.
public sealed record PlayedElsewhere(string Date, int Seconds);

public sealed record LessonProgressDto(string LessonId, int BestStars, DateTimeOffset? CompletedAt, int Attempts);

public sealed record ChildRewardDto(string RewardSlug, DateTimeOffset EarnedAt);

public sealed record RejectedEvent(Guid Id, string Reason);
