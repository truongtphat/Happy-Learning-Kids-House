using DreamyLearn.Api.Features.Media.Pictures;

namespace DreamyLearn.Api.Data.Entities;

/// <summary>Permission for one picture. An AI tool asks for it and then sends the file itself.</summary>
public sealed class PictureUpload
{
    public const int MaxSourceLength = 300;
    public const int MaxDrawnWithLength = 60;

    public required Guid Id { get; set; }

    // Of the secret in the address; the address itself is never stored.
    public required string Hash { get; set; }
    public required Guid StaffId { get; set; }
    public required string Name { get; set; }
    public required PictureUse Use { get; set; }
    public required string Source { get; set; }
    public required string DrawnWith { get; set; }
    public required string MadeWith { get; set; }
    public required DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
}
