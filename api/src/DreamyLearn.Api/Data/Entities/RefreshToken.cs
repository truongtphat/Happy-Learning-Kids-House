namespace DreamyLearn.Api.Data.Entities;

public sealed class RefreshToken
{
    public required Guid Id { get; set; }
    public required Guid ParentId { get; set; }
    public required Guid FamilyId { get; set; }
    public required string TokenHash { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
    public required DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
}
