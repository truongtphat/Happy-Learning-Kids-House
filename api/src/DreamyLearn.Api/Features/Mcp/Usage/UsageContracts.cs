namespace DreamyLearn.Api.Features.Mcp.Usage;

public sealed record UsageQuery(DateOnly? From, DateOnly? To);

/// <param name="Client">The name of the AI tool.</param>
/// <param name="IsSaidByTool">A guest's tool names itself; nobody checks it.</param>
/// <param name="Problems">Answers with something to correct.</param>
/// <param name="Refused">Limit, missing area or unknown tool.</param>
/// <param name="Failed">Our mistakes.</param>
public sealed record UsageTotal(
    DateOnly Day,
    Guid PersonId,
    string? Person,
    string Client,
    bool IsSaidByTool,
    string Tool,
    int Calls,
    int Problems,
    int Refused,
    int Failed,
    long TotalMs);

public sealed record UsageProblem(string Tool, string Code, int Count);

/// <summary>What became of the lessons and proposals a person made in this time.</summary>
/// <param name="Waiting">Sent and not decided yet.</param>
/// <param name="Rounds">How often the accepted ones were sent or changed, together.</param>
public sealed record UsageWork(
    Guid PersonId,
    string? Person,
    int Made,
    int Waiting,
    int Accepted,
    int Declined,
    int Withdrawn,
    int Rounds);

public sealed record UsageResponse(
    DateOnly From,
    DateOnly To,
    IReadOnlyList<UsageTotal> Totals,
    IReadOnlyList<UsageProblem> Problems,
    IReadOnlyList<UsageWork> Work);
