namespace DreamyLearn.Api.Data.Entities;

public sealed class RefreshToken
{
    public required Guid Id { get; set; }
    // Holds the account id for both kinds (parent or staff); AccountKind says which table it points to.
    public required Guid ParentId { get; set; }
    public AccountKind AccountKind { get; set; } = AccountKind.Parent;
    public required Guid FamilyId { get; set; }
    public required string TokenHash { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
    public required DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
}

public enum AccountKind
{
    Parent,
    Staff,
}
