namespace DreamyLearn.Api.Data.Entities;

public sealed class Scene
{
    public required Guid Id { get; set; }
    // The folder of the published files. Made once from the English name, never changed.
    public required string Slug { get; set; }
    public required string NameJson { get; set; }
    public bool Archived { get; set; }
    public int? CurrentPublishedVersion { get; set; }
    public required string DraftJson { get; set; }
    public required DateTimeOffset DraftUpdatedAt { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
    public List<SceneVersion> Versions { get; } = [];
    // PostgreSQL's own row mark (xmin), as in LessonVersion.
    public uint RowVersion { get; set; }
}

// The published scene.json, with id and name. Never changed.
public sealed class SceneVersion
{
    public required Guid SceneId { get; set; }
    public required int Version { get; set; }
    public required string ContentJson { get; set; }
    public required DateTimeOffset PublishedAt { get; set; }
}
