namespace DreamyLearn.Api.Data.Entities;

/// <summary>Something made with an AI tool that is not a lesson. It changes nothing until an admin accepts it.</summary>
public sealed class ContentProposal
{
    public const int MaxTitleLength = 120;
    public const int MaxNoteLength = 500;
    public const int MaxMarkLength = 80;

    public required Guid Id { get; set; }
    public required string Kind { get; set; }
    public required string Title { get; set; }
    public required string ContentJson { get; set; }

    // What the maker saw, for example the version of a scene. A newer one means: look again.
    public string? BasedOn { get; set; }
    public required ProposalStatus Status { get; set; }
    public string? Note { get; set; }
    public required Guid StaffId { get; set; }
    public required string MadeWith { get; set; }
    public required DateTimeOffset CreatedAt { get; set; }
    public required DateTimeOffset UpdatedAt { get; set; }
    public DateTimeOffset? DecidedAt { get; set; }

    // The scene, picture or level it became.
    public Guid? MadeId { get; set; }
}

public enum ProposalStatus
{
    Open,
    Accepted,
    Declined,
    Withdrawn,
}
