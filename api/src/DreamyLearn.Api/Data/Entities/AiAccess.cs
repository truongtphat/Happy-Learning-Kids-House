namespace DreamyLearn.Api.Data.Entities;

public enum AccessState
{
    Waiting,
    Approved,
    Declined,
    Paused,
}

public sealed class GuestKey
{
    public required Guid Id { get; set; }
    public required Guid StaffId { get; set; }
    // SHA-256: the key itself is shown once and never stored.
    public required string Hash { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
    public required DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? LastUsedAt { get; set; }
    public DateTimeOffset? EndedAt { get; set; }
}

public sealed class PasswordReset
{
    public required string Hash { get; set; }
    public required Guid StaffId { get; set; }
    public required DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
}

// Codes and ids only: no texts, keys, emails or internet addresses.
public sealed class SecurityEvent
{
    public required Guid Id { get; set; }
    public required DateTimeOffset At { get; set; }
    public required string Kind { get; set; }
    // No foreign keys: the log outlives a deleted account.
    public Guid? StaffId { get; set; }
    public Guid? ById { get; set; }
    public string? Detail { get; set; }
}

// One row. Without it everything is off.
public sealed class AiSettings
{
    public const int OnlyId = 1;

    public int Id { get; set; } = OnlyId;
    public bool AccessOn { get; set; }
    public bool RequestsOn { get; set; }
}
