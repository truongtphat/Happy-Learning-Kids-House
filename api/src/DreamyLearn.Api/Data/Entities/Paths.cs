namespace DreamyLearn.Api.Data.Entities;

public sealed class LearningPath
{
    public required Guid Id { get; set; }
    public required Guid ParentId { get; set; }
    public required string Title { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
    public required DateTimeOffset UpdatedAt { get; set; }
    public List<LearningPathItem> Items { get; } = [];
}

public sealed class LearningPathItem
{
    public required Guid PathId { get; set; }
    public required int Position { get; set; }
    public required Guid LessonId { get; set; }
}

public sealed class LearningPathChild
{
    public required Guid ChildId { get; set; }
    public required Guid PathId { get; set; }
    public required DateTimeOffset GivenAt { get; set; }
}
