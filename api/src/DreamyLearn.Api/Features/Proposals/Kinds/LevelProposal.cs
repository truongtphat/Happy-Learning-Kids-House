using System.Security.Cryptography;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Lessons;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Proposals.Kinds;

/// <param name="Island">The name of the island in addresses, for example <c>math</c>.</param>
/// <param name="Title">For a new level.</param>
/// <param name="ContentLanguage">For a new level that teaches one language.</param>
/// <param name="Order">For a new order: the ids of all levels of the island.</param>
public sealed record LevelContent(
    string Island,
    LocalizedTextResponse? Title = null,
    string? ContentLanguage = null,
    IReadOnlyList<Guid>? Order = null);

public sealed class LevelProposal(DreamyLearnDbContext db, LevelService levels) : ProposalKind<LevelContent>(db)
{
    public override string Name => "level";

    public override string Area => AiAreas.Levels;

    protected override LevelContent Clean(LevelContent content) => content.Title is not { } title
        ? content
        : content with { Title = new LocalizedTextResponse(title.En.Trim(), title.Vi.Trim()) };

    protected override string TitleOf(LevelContent content) => content.Title?.En ?? content.Island;

    protected override void Check(LevelContent content, ProposalProblems problems)
    {
        problems.CheckText(content.Island, "island");
        if (content.Title is null == content.Order is null || (content.Title is null && content.ContentLanguage is not null))
        {
            problems.Add(ProposalProblems.NewOrOrder, string.Empty);
        }
        else if (content.Title is { } title)
        {
            var request = new CreateLevelRequest(Guid.Empty, new LocalizedTextInput(title.En, title.Vi), content.ContentLanguage);
            problems.AddRange(LessonRequestValidator.ValidateNewLevel(request), string.Empty);
        }
    }

    protected override async Task CheckReferencesAsync(
        LevelContent content,
        IReadOnlyList<MediaAsset> pictures,
        ProposalProblems problems,
        CancellationToken cancellationToken)
    {
        if (await FindIslandAsync(content, cancellationToken) is not { } island)
        {
            problems.Add(ProposalProblems.UnknownIsland, "island");
        }
        else if (content.Order is { } order && await levels.FindOrderProblemAsync(island, order, cancellationToken) is { } problem)
        {
            problems.Add(LevelProblemCodes.Of(problem), "order");
        }
    }

    // A new level always goes to the end; only an order depends on the order before.
    protected override async Task<string?> FindMarkAsync(LevelContent content, CancellationToken cancellationToken)
    {
        if (content.Order is null)
        {
            return null;
        }

        var island = await FindIslandAsync(content, cancellationToken);
        var ids = await Db.Levels.Where(level => level.IslandId == island).OrderBy(level => level.Sort).Select(level => level.Id).ToListAsync(cancellationToken);
        return MarkOf(ids);
    }

    public static string MarkOf(IEnumerable<Guid> levelIds) =>
        Convert.ToHexStringLower(SHA256.HashData(levelIds.SelectMany(id => id.ToByteArray()).ToArray()));

    protected override async Task<Acceptance> AcceptAsync(LevelContent content, CancellationToken cancellationToken)
    {
        var island = await FindIslandAsync(content, cancellationToken) ?? Guid.Empty;
        if (content.Order is { } order)
        {
            var refused = await levels.ReorderAsync(island, order, cancellationToken);
            return new Acceptance(refused is { } reason ? LevelProblemCodes.Of(reason) : null);
        }

        var (level, problem) = await levels.CreateAsync(island, content.Title!, content.ContentLanguage, cancellationToken);
        return new Acceptance(problem is { } why ? LevelProblemCodes.Of(why) : null, level?.Id);
    }

    private Task<Guid?> FindIslandAsync(LevelContent content, CancellationToken cancellationToken) =>
        Db.Islands.Where(island => island.Slug == content.Island).Select(island => (Guid?)island.Id).FirstOrDefaultAsync(cancellationToken);
}
