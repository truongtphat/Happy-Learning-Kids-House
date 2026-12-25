using System.Text.Json;
using DreamyLearn.Api.Features.Lessons.Checks;

namespace DreamyLearn.Api.Features.Proposals;

/// <param name="Status"><c>open</c>, <c>accepted</c>, <c>declined</c> or <c>withdrawn</c>.</param>
/// <param name="Kind">For example <c>scene</c>.</param>
public sealed record ProposalListQuery(string? Status, string? Kind);

public sealed record ProposalListItem(
    Guid Id,
    string Kind,
    string Title,
    string Status,
    string? MadeBy,
    string MadeWith,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    DateTimeOffset? DecidedAt,
    string? Note);

public sealed record ProposalPicture(string File, Guid MediaId);

/// <param name="Proposal">What the list shows too.</param>
/// <param name="Content">The proposal itself; its fields depend on the kind.</param>
/// <param name="ContentHash">Names exactly this content when accepting.</param>
/// <param name="HasNewerState">What it builds on has changed since it was made.</param>
/// <param name="Pictures">The pictures in it, also those not in the library yet.</param>
/// <param name="Problems">Why it cannot be accepted now.</param>
/// <param name="MadeId">What it became.</param>
public sealed record ProposalResponse(
    ProposalListItem Proposal,
    JsonElement Content,
    string ContentHash,
    bool HasNewerState,
    IReadOnlyList<ProposalPicture> Pictures,
    IReadOnlyList<ContentProblem> Problems,
    Guid? MadeId);

public sealed record AcceptProposalRequest(string? ContentHash, bool EvenIfNewer = false, string? Note = null);

public sealed record DeclineProposalRequest(string? Note);
