namespace DreamyLearn.Api.Data.Entities;

// An AI tool has opened the browser and waits for the person to allow it or not.
public sealed class AiConnectRequest
{
    public required Guid Id { get; set; }
    public required string ToolId { get; set; }
    // As the tool sent it. After the answer exactly this comes back, so nothing can be exchanged on the way.
    public required string Query { get; set; }
    public required DateTimeOffset ExpiresAt { get; set; }
    public Guid? StaffId { get; set; }
    public bool? IsAllowed { get; set; }
    public string? AnswerHash { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
}
