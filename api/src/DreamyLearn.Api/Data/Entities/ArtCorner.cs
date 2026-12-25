namespace DreamyLearn.Api.Data.Entities;

public sealed class ColoringPage
{
    public required Guid Id { get; set; }
    public required string NameJson { get; set; }
    public required string Theme { get; set; }
    public required Guid MediaId { get; set; }
    public required bool Shown { get; set; }
    public required int Sort { get; set; }
    public required DateTimeOffset UpdatedAt { get; set; }
    // PostgreSQL's own row mark (xmin), as in LessonVersion.
    public uint RowVersion { get; set; }
}

// One row for the whole Art corner: crayons always change together.
public sealed class ArtKit
{
    public const int OnlyId = 1;

    public required int Id { get; set; }
    public required string BoxesJson { get; set; }
    public required string SizesJson { get; set; }
    public required DateTimeOffset UpdatedAt { get; set; }
    public DateTimeOffset? PublishedAt { get; set; }
    // The file as children have it, to see what a new publish would change.
    public string? PublishedJson { get; set; }
    public uint RowVersion { get; set; }
}
