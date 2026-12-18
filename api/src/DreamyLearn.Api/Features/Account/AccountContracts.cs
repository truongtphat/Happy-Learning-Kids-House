namespace DreamyLearn.Api.Features.Account;

public sealed record DeleteAccountRequest(string? Password);

public sealed record AccountExport(
    DateTimeOffset ExportedAt,
    ExportedAccount Account,
    IReadOnlyList<ExportedChild> Children);

public sealed record ExportedAccount(string Email, string UiLocale, DateTimeOffset ConsentAt, DateTimeOffset CreatedAt);

public sealed record ExportedChild(
    Guid Id,
    string Nickname,
    string AvatarId,
    int BirthYear,
    string UiLocale,
    bool AutoVoice,
    bool HasPicturePin,
    DateTimeOffset CreatedAt,
    IReadOnlyList<ExportedLessonProgress> LessonProgress,
    IReadOnlyList<ExportedPlayDay> PlayDays,
    IReadOnlyList<ExportedReward> Rewards);

public sealed record ExportedLessonProgress(string LessonId, int BestStars, DateTimeOffset? CompletedAt, int Attempts);

public sealed record ExportedPlayDay(DateOnly Date, int Seconds);

public sealed record ExportedReward(string Slug, DateTimeOffset EarnedAt);

// Plain rows the endpoint reads from the database, so the builder needs no DbContext.
public sealed record LessonProgressRow(Guid ChildId, string LessonSlug, int BestStars, DateTimeOffset? CompletedAt, int Attempts);

public sealed record ChildRewardRow(Guid ChildId, string Slug, DateTimeOffset EarnedAt);
