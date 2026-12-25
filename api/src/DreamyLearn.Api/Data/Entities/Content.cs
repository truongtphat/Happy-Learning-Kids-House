namespace DreamyLearn.Api.Data.Entities;

public sealed class Island
{
    public required Guid Id { get; set; }
    public required string Slug { get; set; }
    public required int Sort { get; set; }
    public required string Color { get; set; }
    public required string NameJson { get; set; }
    public required IslandStatus Status { get; set; }
    public Guid? SceneId { get; set; }
    public List<Level> Levels { get; } = [];
}

public sealed class Level
{
    public required Guid Id { get; set; }
    public required Guid IslandId { get; set; }
    public required int Sort { get; set; }
    public required string TitleJson { get; set; }

    // Set when the level teaches in one fixed language; levels with the same language form a path.
    public string? ContentLanguage { get; set; }
    public List<Lesson> Lessons { get; } = [];
}

public sealed class Lesson
{
    public required Guid Id { get; set; }
    public required Guid LevelId { get; set; }
    public required string Slug { get; set; }
    public required int Sort { get; set; }
    public required string TitleJson { get; set; }
    public int? CurrentPublishedVersion { get; set; }

    // Empty: the lesson uses the scene of its island.
    public Guid? SceneId { get; set; }
    public List<LessonVersion> Versions { get; } = [];
}

public sealed class LessonVersion
{
    public const int MaxToolNameLength = 60;

    public required Guid Id { get; set; }
    public required Guid LessonId { get; set; }
    public required int Version { get; set; }
    public required string ContentJson { get; set; }
    public required LessonVersionStatus Status { get; set; }
    public Guid? AuthorId { get; set; }
    public Guid? ReviewerId { get; set; }
    public string? ReviewNote { get; set; }
    public DateTimeOffset? SentAt { get; set; }

    // Name of the AI tool that worked on this or an earlier version. Empty: made by hand.
    public string? MadeWith { get; set; }
    public string? PackUrl { get; set; }
    public string? PackHash { get; set; }
    public DateTimeOffset? PublishedAt { get; set; }
    // PostgreSQL's own row mark (xmin): a save fails when someone else changed the row since it was read.
    public uint RowVersion { get; set; }
}

public sealed class MediaAsset
{
    public const int MaxNameLength = 80;

    public required Guid Id { get; set; }
    public required string R2Key { get; set; }
    public string? Name { get; set; }
    public required MediaKind Kind { get; set; }
    public string? Locale { get; set; }
    public Guid? VoiceId { get; set; }
    public required long Bytes { get; set; }
    public int? DurationMs { get; set; }

    // Set while an upload by an AI tool waits: only its maker may use it. Empty: it is in the library.
    public Guid? OwnerId { get; set; }
    public DateTimeOffset? UploadedAt { get; set; }
    public string? MadeWith { get; set; }

    // Where the picture comes from and what drew it, as the maker says. For the review.
    public string? Source { get; set; }
    public string? DrawnWith { get; set; }
}

public sealed class Voice
{
    public required Guid Id { get; set; }
    public required string Name { get; set; }
    public required string Locale { get; set; }
    public string? Accent { get; set; }
    public required VoiceKind Kind { get; set; }
    public string? TtsProviderVoice { get; set; }
    public string? SampleUrl { get; set; }
    public required bool Active { get; set; }
}

public sealed class CurriculumTag
{
    public required Guid Id { get; set; }
    public required string Framework { get; set; }
    public required string Subject { get; set; }
    public required string GradeOrLevel { get; set; }
    public required string Code { get; set; }
    public required string DescriptionJson { get; set; }
}

public sealed class LessonCurriculum
{
    public required Guid LessonId { get; set; }
    public required Guid CurriculumTagId { get; set; }
}

public enum IslandStatus
{
    Live,
    ComingSoon,
}

public enum LessonVersionStatus
{
    Draft,
    InReview,
    Published,
    Archived,
}

public enum MediaKind
{
    Image,
    Audio,
}

public enum VoiceKind
{
    Human,
    Tts,
}
