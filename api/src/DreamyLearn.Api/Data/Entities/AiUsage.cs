namespace DreamyLearn.Api.Data.Entities;

/// <summary>One call of a tool by an AI. Never what was written or asked, only our own codes.</summary>
public sealed class AiCall
{
    public required Guid Id { get; set; }
    public required DateTimeOffset At { get; set; }
    public required Guid StaffId { get; set; }

    // The name of the AI tool; for guests it is only what the tool says.
    public required string Client { get; set; }
    public required string Tool { get; set; }
    public required AiCallOutcome Outcome { get; set; }
    public string? Code { get; set; }
    public required int DurationMs { get; set; }
    public required int RequestBytes { get; set; }
    public required int AnswerBytes { get; set; }

    // The lesson version or proposal it was about.
    public Guid? ItemId { get; set; }
}

public enum AiCallOutcome
{
    Done,
    // The tool answered with a problem the AI can solve.
    Problem,
    // A limit, a missing area or an unknown tool: nothing ran.
    Refused,
    // Our mistake.
    Failed,
}

public sealed class AiUsageDay
{
    public required DateOnly Day { get; set; }
    public required Guid StaffId { get; set; }
    public required string Client { get; set; }
    public required string Tool { get; set; }
    public required int Calls { get; set; }
    public required int Problems { get; set; }
    public required int Refused { get; set; }
    public required int Failed { get; set; }
    public required long TotalMs { get; set; }
}

/// <summary>Counts for limits, apart from the numbers above: these must be right, or the call is refused.</summary>
public sealed class AiCallCount
{
    // A person, a connection, or nobody's id for everyone together.
    public required Guid Who { get; set; }
    public required AiCountWindow Window { get; set; }
    public required DateTimeOffset StartsAt { get; set; }
    public required int Calls { get; set; }
}

public enum AiCountWindow
{
    Minute,
    Day,
    Refused,
}
