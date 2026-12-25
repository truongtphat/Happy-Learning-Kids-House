using System.Globalization;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Scenes;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Proposals.Kinds;

/// <param name="CopyOf">The scene it changes. The original stays; accepting makes a new one.</param>
public sealed record SceneProposalContent(ArtName Name, SceneContent Scene, Guid? CopyOf = null);

public sealed class SceneProposal(DreamyLearnDbContext db) : ProposalKind<SceneProposalContent>(db)
{
    private const int MaxNameLength = 40;
    private const string NotPublished = "0";

    private static readonly ArtName _copyMark = new(" (proposal)", " (đề xuất)");

    public override string Name => "scene";

    public override string Area => AiAreas.Scenes;

    protected override SceneProposalContent Clean(SceneProposalContent content) => content with { Name = ProposalNames.Trim(content.Name) };

    protected override string TitleOf(SceneProposalContent content) => content.Name.En;

    protected override IReadOnlyList<string> PicturesOf(SceneProposalContent content) => SceneContentRules.Pictures(content.Scene);

    protected override void Check(SceneProposalContent content, ProposalProblems problems)
    {
        var name = ToSceneName(content.Name);
        if (SceneContentRules.CheckNewName(name) is { } nameError)
        {
            problems.Add(nameError, "name");
        }

        ProposalNames.Check(content.Name, "name", problems);
        if (SceneContentRules.Read(JsonElement.Parse(SceneJson.Write(content.Scene))) is null)
        {
            problems.Add(SceneContentRules.InvalidScene, "scene");
            return;
        }

        if (content.Scene.Background is null)
        {
            problems.Add(SceneContentRules.MissingPicture, "scene.background");
        }

        for (var index = 0; index < content.Scene.Friends.Count; index++)
        {
            problems.CheckText(content.Scene.Friends[index].Id, $"scene.friends.{index}.id");
        }
    }

    protected override async Task CheckReferencesAsync(
        SceneProposalContent content,
        IReadOnlyList<MediaAsset> pictures,
        ProposalProblems problems,
        CancellationToken cancellationToken)
    {
        if (pictures.Sum(picture => picture.Bytes) > SceneContentRules.MaxPictureBytes)
        {
            problems.Add(SceneContentRules.SceneTooLarge, "scene");
        }

        if (content.CopyOf is { } id && !await Db.Scenes.AnyAsync(scene => scene.Id == id && scene.CurrentPublishedVersion != null, cancellationToken))
        {
            problems.Add(ProposalProblems.UnknownScene, "copyOf");
        }
    }

    protected override async Task<string?> FindMarkAsync(SceneProposalContent content, CancellationToken cancellationToken)
    {
        if (content.CopyOf is not { } id)
        {
            return null;
        }

        var version = await Db.Scenes.Where(scene => scene.Id == id).Select(scene => scene.CurrentPublishedVersion).FirstOrDefaultAsync(cancellationToken);
        return version?.ToString(CultureInfo.InvariantCulture) ?? NotPublished;
    }

    protected override async Task<Acceptance> AcceptAsync(SceneProposalContent content, CancellationToken cancellationToken)
    {
        var name = content.CopyOf is null
            ? content.Name
            : new ArtName(WithMark(content.Name.En, _copyMark.En), WithMark(content.Name.Vi, _copyMark.Vi));
        var (scene, error) = await SceneDrafts.CreateAsync(Db, ToSceneName(name), SceneJson.Write(content.Scene), cancellationToken);
        return new Acceptance(error, scene?.Id);
    }

    private static string WithMark(string name, string mark) =>
        name[..Math.Min(name.Length, MaxNameLength - mark.Length)].TrimEnd() + mark;

    private static LocalizedTextResponse ToSceneName(ArtName name) => new(name.En, name.Vi);
}
