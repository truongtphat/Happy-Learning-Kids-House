using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Account;

public static class AccountExportBuilder
{
    // Password and PIN hashes, refresh tokens and progress events are deliberately not mapped.
    public static AccountExport Build(
        DateTimeOffset exportedAt,
        ParentAccount parent,
        IReadOnlyList<ChildProfile> children,
        IReadOnlyList<LessonProgressRow> lessonProgress,
        IReadOnlyList<ChildPlayDay> playDays,
        IReadOnlyList<ChildRewardRow> rewards)
    {
        var account = new ExportedAccount(parent.Email, parent.UiLocale, parent.ConsentAt, parent.CreatedAt);
        var exportedChildren = children
            .Select(child => new ExportedChild(
                child.Id,
                child.Nickname,
                child.AvatarId,
                child.BirthYear,
                child.UiLocale,
                child.AutoVoice,
                child.PicturePinHash is not null,
                child.CreatedAt,
                LessonProgressFor(child.Id, lessonProgress),
                PlayDaysFor(child.Id, playDays),
                RewardsFor(child.Id, rewards)))
            .ToList();

        return new AccountExport(exportedAt, account, exportedChildren);
    }

    private static List<ExportedLessonProgress> LessonProgressFor(Guid childId, IReadOnlyList<LessonProgressRow> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.LessonSlug, StringComparer.Ordinal)
            .Select(row => new ExportedLessonProgress(row.LessonSlug, row.BestStars, row.CompletedAt, row.Attempts))
            .ToList();

    private static List<ExportedPlayDay> PlayDaysFor(Guid childId, IReadOnlyList<ChildPlayDay> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.Day)
            .Select(row => new ExportedPlayDay(row.Day, row.Seconds))
            .ToList();

    private static List<ExportedReward> RewardsFor(Guid childId, IReadOnlyList<ChildRewardRow> rows) =>
        rows
            .Where(row => row.ChildId == childId)
            .OrderBy(row => row.Slug, StringComparer.Ordinal)
            .Select(row => new ExportedReward(row.Slug, row.EarnedAt))
            .ToList();
}
