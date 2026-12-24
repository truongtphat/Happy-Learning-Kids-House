namespace DreamyLearn.Api.Data.Entities;

public sealed class ProgressEvent
{
    public required Guid Id { get; set; }
    public required Guid ChildId { get; set; }
    public required Guid LessonId { get; set; }
    public required int LessonVersion { get; set; }
    public string? ActivityId { get; set; }
    public required ProgressEventType Type { get; set; }
    public required string PayloadJson { get; set; }
    public required DateTimeOffset OccurredAt { get; set; }
    public required DateTimeOffset ReceivedAt { get; set; }
}

public sealed class LessonProgress
{
    public required Guid ChildId { get; set; }
    public required Guid LessonId { get; set; }
    public required int BestStars { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public required int Attempts { get; set; }
    public required DateTimeOffset UpdatedAt { get; set; }
}

// What the adult sees of one lesson. Not synced to devices, unlike LessonProgress.
public sealed class LessonPractice
{
    public required Guid ChildId { get; set; }
    public required Guid LessonId { get; set; }
    public required int Visits { get; set; }
    // Null until the first event that carries a time: older app versions send none.
    public int? Seconds { get; set; }
    public required int Questions { get; set; }
    public required int FirstTryCorrect { get; set; }
    public required DateTimeOffset LastPlayedAt { get; set; }
}

public sealed class ChildPlayDay
{
    public required Guid ChildId { get; set; }
    public required DateOnly Day { get; set; }
    // A random number per child and device, so time on several devices can be added up.
    public required Guid SourceId { get; set; }
    public required int Seconds { get; set; }
    // Part of Seconds, not on top of it.
    public int ArtSeconds { get; set; }
    public int Drawings { get; set; }
    public required DateTimeOffset UpdatedAt { get; set; }
}

public sealed class Reward
{
    public required Guid Id { get; set; }
    public required string Slug { get; set; }
    public required string NameJson { get; set; }
    public required string Image { get; set; }
}

public sealed class ChildReward
{
    public required Guid ChildId { get; set; }
    public required Guid RewardId { get; set; }
    public required DateTimeOffset EarnedAt { get; set; }
}

public enum ProgressEventType
{
    Started,
    Answered,
    Completed,
}
