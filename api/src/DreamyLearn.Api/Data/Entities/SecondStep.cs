namespace DreamyLearn.Api.Data.Entities;

// The code from an authenticator app that staff type after the password. Both secrets are encrypted; see SecretBox.
public sealed class SecondStep
{
    public required Guid StaffId { get; set; }
    public byte[]? Secret { get; set; }
    // Waits until the person has typed a first code, so a broken setup locks nobody out.
    public byte[]? PendingSecret { get; set; }
    // Codes of this and earlier 30-second steps are refused: each works once.
    public long LastUsedStep { get; set; }
}

public sealed class RecoveryCode
{
    public required string Hash { get; set; }
    public required Guid StaffId { get; set; }
}

// "Remember this computer": the password alone is enough there until the end date.
public sealed class KnownComputer
{
    public required string Hash { get; set; }
    public required Guid StaffId { get; set; }
    public required DateTimeOffset ExpiresAt { get; set; }
}
