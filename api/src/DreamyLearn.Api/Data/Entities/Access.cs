namespace DreamyLearn.Api.Data.Entities;

// The time during which a child may play. Rows are kept as history; see AccessPassRules for the current one.
public sealed class AccessPass
{
    public required Guid Id { get; set; }
    public required Guid ChildId { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
    public required DateTimeOffset EndsAt { get; set; }
    // Set when an adult ends the pass early or replaces it.
    public DateTimeOffset? EndedAt { get; set; }
    // Renewed on the child's device with the grown-up PIN.
    public required bool RenewedOnDevice { get; set; }
}

public sealed class DeviceLink
{
    public required Guid Id { get; set; }
    public required Guid ChildId { get; set; }
    public required string TokenHash { get; set; }
    public required string DeviceKind { get; set; }
    public required DateTimeOffset LinkedAt { get; set; }
    public required DateTimeOffset LastSeenAt { get; set; }
}

public sealed class DeviceLinkCode
{
    public required Guid Id { get; set; }
    public required Guid ChildId { get; set; }
    public required string CodeHash { get; set; }
    public required DateTimeOffset ExpiresAt { get; set; }
}
