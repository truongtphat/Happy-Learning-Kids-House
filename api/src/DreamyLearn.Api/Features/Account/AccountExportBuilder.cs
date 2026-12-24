using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Summary;

namespace DreamyLearn.Api.Features.Account;

public static class AccountExportBuilder
{
    // Password, PIN, sign-in and device token hashes are deliberately not mapped: they are secrets, not information.
    public static AccountExport Build(
        DateTimeOffset exportedAt,
        ParentAccount parent,
        IReadOnlyList<ChildProfile> children,
        AccountExportRows rows)
    {
        var account = new ExportedAccount(parent.Email, parent.UiLocale, parent.ConsentAt, parent.ConsentVersion, parent.GrownUpPinHash is not null, parent.CreatedAt);
        var exportedChildren = children
            .Select(child => new ExportedChild(
                child.Id,
                child.Nickname,
                child.AvatarId,
                child.BirthYear,
                child.UiLocale,
                child.VoiceEnId,
                child.VoiceViId,
                child.AutoVoice,
                child.PicturePinHash is not null,
                child.DailyLimitMinutes,
                child.CreatedAt,
                LessonProgressFor(child.Id, rows.LessonProgress),
                LessonRecordFor(child.Id, rows.LessonRecord),
                PlayDaysFor(child.Id, rows.PlayDays),
                RewardsFor(child.Id, rows.Rewards),
                LearningEventsFor(child.Id, rows.LearningEvents),
                AccessPassesFor(child.Id, rows.AccessPasses),
                DevicesFor(child.Id, rows.Devices)))
            .ToList();

        return new AccountExport(exportedAt, account, SessionsFrom(rows.Sessions), exportedChildren, rows.Paths);
    }

    // Each token refresh adds a row to the same family, so one family is one sign-in.
    private static List<ExportedSession> SessionsFrom(IReadOnlyList<SessionRow> rows) =>
        rows
            .GroupBy(row => row.FamilyId)
            .Select(family => new ExportedSession(
                family.Min(row => row.CreatedAt),
                family.Max(row => row.CreatedAt),
                family.Max(row => row.ExpiresAt)))
            .OrderBy(session => session.SignedInAt)
            .ToList();

    private static List<ExportedAccessPass> AccessPassesFor(Guid childId, IReadOnlyList<AccessPass> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.CreatedAt)
            .Select(row => new ExportedAccessPass(row.CreatedAt, row.EndsAt, row.EndedAt, row.RenewedOnDevice))
            .ToList();

    private static List<ExportedDevice> DevicesFor(Guid childId, IReadOnlyList<DeviceLink> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.LinkedAt)
            .Select(row => new ExportedDevice(row.DeviceKind, row.LinkedAt, row.LastSeenAt))
            .ToList();

    private static List<ExportedLearningEvent> LearningEventsFor(Guid childId, IReadOnlyList<LearningEventRow> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.Event.OccurredAt)
            .Select(row => new ExportedLearningEvent(
                row.LessonSlug,
                row.Event.LessonVersion,
                row.Event.ActivityId,
                JsonNamingPolicy.CamelCase.ConvertName(row.Event.Type.ToString()),
                JsonElement.Parse(row.Event.PayloadJson),
                row.Event.OccurredAt,
                row.Event.ReceivedAt))
            .ToList();

    private static List<ExportedLessonProgress> LessonProgressFor(Guid childId, IReadOnlyList<LessonProgressRow> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.LessonSlug, StringComparer.Ordinal)
            .Select(row => new ExportedLessonProgress(row.LessonSlug, row.BestStars, row.CompletedAt, row.Attempts))
            .ToList();

    private static List<LessonRecordDto> LessonRecordFor(Guid childId, IReadOnlyList<ChildLessonRecord> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .Select(row => row.Lesson)
            .OrderBy(lesson => lesson.LessonId, StringComparer.Ordinal)
            .ToList();

    private static List<ExportedPlayDay> PlayDaysFor(Guid childId, IReadOnlyList<ChildPlayDay> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.Day)
            .ThenBy(row => row.SourceId)
            .Select(row => new ExportedPlayDay(row.Day, row.SourceId, row.Seconds, row.ArtSeconds, row.Drawings))
            .ToList();

    private static List<ExportedReward> RewardsFor(Guid childId, IReadOnlyList<ChildRewardRow> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.Slug, StringComparer.Ordinal)
            .Select(row => new ExportedReward(row.Slug, row.EarnedAt))
            .ToList();
}
