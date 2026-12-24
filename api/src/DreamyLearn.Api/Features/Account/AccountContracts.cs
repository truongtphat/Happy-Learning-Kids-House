using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Summary;

namespace DreamyLearn.Api.Features.Account;

public sealed record DeleteAccountRequest(string? Password);

public sealed record AccountExport(
    DateTimeOffset ExportedAt,
    ExportedAccount Account,
    IReadOnlyList<ExportedSession> Sessions,
    IReadOnlyList<ExportedChild> Children,
    IReadOnlyList<ExportedPath> Paths);

public sealed record ExportedPath(
    string Title,
    IReadOnlyList<string> LessonIds,
    IReadOnlyList<ExportedPathChild> GivenTo,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record ExportedPathChild(Guid ChildId, DateTimeOffset GivenAt);

public sealed record ExportedAccount(string Email, string UiLocale, DateTimeOffset ConsentAt, string ConsentVersion, bool HasGrownUpPin, DateTimeOffset CreatedAt);

public sealed record ExportedSession(DateTimeOffset SignedInAt, DateTimeOffset LastUsedAt, DateTimeOffset ExpiresAt);

public sealed record ExportedChild(
    Guid Id,
    string Nickname,
    string AvatarId,
    int BirthYear,
    string UiLocale,
    Guid? VoiceEnId,
    Guid? VoiceViId,
    bool AutoVoice,
    bool HasPicturePin,
    int DailyLimitMinutes,
    DateTimeOffset CreatedAt,
    IReadOnlyList<ExportedLessonProgress> LessonProgress,
    IReadOnlyList<LessonRecordDto> LessonRecord,
    IReadOnlyList<ExportedPlayDay> PlayDays,
    IReadOnlyList<ExportedReward> Rewards,
    IReadOnlyList<ExportedLearningEvent> LearningEvents,
    IReadOnlyList<ExportedAccessPass> AccessPasses,
    IReadOnlyList<ExportedDevice> Devices);

public sealed record ExportedAccessPass(DateTimeOffset OpenedAt, DateTimeOffset EndsAt, DateTimeOffset? EndedAt, bool RenewedOnDevice);

public sealed record ExportedDevice(string DeviceKind, DateTimeOffset LinkedAt, DateTimeOffset LastSeenAt);

public sealed record ExportedLessonProgress(string LessonId, int BestStars, DateTimeOffset? CompletedAt, int Attempts);

public sealed record ExportedPlayDay(DateOnly Date, Guid SourceId, int Seconds, int ArtSeconds, int Drawings);

public sealed record ExportedReward(string Slug, DateTimeOffset EarnedAt);

public sealed record ExportedLearningEvent(
    string LessonId,
    int LessonVersion,
    string? ActivityId,
    string Type,
    JsonElement Details,
    DateTimeOffset OccurredAt,
    DateTimeOffset ReceivedAt);

// Plain rows the endpoint reads from the database, so the builder needs no DbContext.
public sealed record LessonProgressRow(Guid ChildId, string LessonSlug, int BestStars, DateTimeOffset? CompletedAt, int Attempts);

public sealed record ChildRewardRow(Guid ChildId, string Slug, DateTimeOffset EarnedAt);

public sealed record LearningEventRow(Guid ChildId, string LessonSlug, ProgressEvent Event);

public sealed record SessionRow(Guid FamilyId, DateTimeOffset CreatedAt, DateTimeOffset ExpiresAt);

public sealed record AccountExportRows(
    IReadOnlyList<LessonProgressRow> LessonProgress,
    IReadOnlyList<ChildLessonRecord> LessonRecord,
    IReadOnlyList<ChildPlayDay> PlayDays,
    IReadOnlyList<ChildRewardRow> Rewards,
    IReadOnlyList<LearningEventRow> LearningEvents,
    IReadOnlyList<SessionRow> Sessions,
    IReadOnlyList<AccessPass> AccessPasses,
    IReadOnlyList<DeviceLink> Devices,
    IReadOnlyList<ExportedPath> Paths);
