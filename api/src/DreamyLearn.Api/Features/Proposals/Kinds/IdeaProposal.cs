using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;

namespace DreamyLearn.Api.Features.Proposals.Kinds;

public sealed record IdeaContent(string Title, string Text);

/// <summary>Something that needs code, such as a new island. Accepting only marks it as wanted.</summary>
public sealed class IdeaProposal(DreamyLearnDbContext db) : ProposalKind<IdeaContent>(db)
{
    internal const int MaxTextLength = 10_000;

    public override string Name => "idea";

    public override string Area => AiAreas.Ideas;

    protected override IdeaContent Clean(IdeaContent content) => new(content.Title.Trim(), content.Text.Trim());

    protected override string TitleOf(IdeaContent content) => content.Title;

    // Only the admin reads it, as plain text, so other alphabets and addresses are fine.
    protected override void Check(IdeaContent content, ProposalProblems problems)
    {
        if (PlainText.Read(content.Title, ContentProposal.MaxTitleLength) is null)
        {
            problems.Add(ProposalProblems.InvalidText, "title");
        }

        if (PlainText.Read(content.Text, MaxTextLength, allowLines: true) is null)
        {
            problems.Add(ProposalProblems.InvalidText, "text");
        }
    }

    protected override Task<Acceptance> AcceptAsync(IdeaContent content, CancellationToken cancellationToken) =>
        Task.FromResult(new Acceptance());
}
