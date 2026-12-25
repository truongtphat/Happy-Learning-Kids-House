using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons.Checks;

namespace DreamyLearn.Api.Features.Proposals;

/// <param name="ContentJson">What is stored: the content as it was understood, not as it was sent. Null when it cannot be read.</param>
public sealed record ProposalReading(string Title, string? ContentJson, IReadOnlyList<ContentProblem> Problems);

/// <param name="Error">Why it could not be made, or null.</param>
/// <param name="MadeId">What was made, when there is something to open.</param>
public sealed record Acceptance(string? Error = null, Guid? MadeId = null);

/// <summary>One kind of proposal. A new kind is a new class and a line in <see cref="ProposalSetup"/>.</summary>
public interface IProposalKind
{
    string Name { get; }

    /// <summary>One of <see cref="AiAccess.AiAreas"/>.</summary>
    string Area { get; }

    ProposalReading Read(JsonElement content);

    /// <summary>What only the database knows: pictures and other things the content names.</summary>
    Task<IReadOnlyList<ContentProblem>> CheckReferencesAsync(string contentJson, Guid makerId, CancellationToken cancellationToken);

    IReadOnlyList<string> PicturesOf(string contentJson);

    /// <summary>Marks the state the proposal builds on, or null when it builds on nothing.</summary>
    Task<string?> FindMarkAsync(string contentJson, CancellationToken cancellationToken);

    /// <summary>Makes a draft or hidden thing of it, inside the caller's transaction. Never publishes.</summary>
    Task<Acceptance> AcceptAsync(ContentProposal proposal, CancellationToken cancellationToken);
}
