namespace DreamyLearn.Api.Data.Entities;

public sealed class ParentAccount
{
    public required Guid Id { get; set; }
    public required string Email { get; set; }
    public required string PasswordHash { get; set; }
    public required string UiLocale { get; set; }
    public required DateTimeOffset ConsentAt { get; set; }
    // Which consent text the parent accepted; see ConsentVersions.
    public required string ConsentVersion { get; set; }
    // Renews an access pass on a child's device without internet; see GrownUpPin.
    public string? GrownUpPinHash { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
    public List<ChildProfile> Children { get; } = [];
}

public sealed class ChildProfile
{
    public required Guid Id { get; set; }
    public required Guid ParentId { get; set; }
    public required string Nickname { get; set; }
    public required string AvatarId { get; set; }
    public required int BirthYear { get; set; }
    public required string UiLocale { get; set; }
    public Guid? VoiceEnId { get; set; }
    public Guid? VoiceViId { get; set; }
    public required bool AutoVoice { get; set; }
    public string? PicturePinHash { get; set; }
    // 0 means no limit.
    public int DailyLimitMinutes { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
}

public sealed class StaffUser
{
    public required Guid Id { get; set; }
    public required string Email { get; set; }
    public required string PasswordHash { get; set; }
    public required StaffRole Role { get; set; }
}

public enum StaffRole
{
    Admin,
    Author,
    Reviewer,
}
