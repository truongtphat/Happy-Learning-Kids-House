using System.ComponentModel;
using System.Globalization;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Scenes;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Design;

[McpServerToolType]
public sealed class SceneTools(DreamyLearnDbContext db, ProposalWriter proposals)
{
    [ForArea(AiAreas.Scenes)]
    [McpServerTool(Name = "list_scenes", Title = "List scenes", ReadOnly = true, OpenWorld = false)]
    [Description("The published scenes, and everything a scene can choose from.")]
    public async Task<CallToolResult> ListScenesAsync(CancellationToken cancellationToken = default)
    {
        var scenes = await db.Scenes.AsNoTracking()
            .Where(scene => scene.CurrentPublishedVersion != null && !scene.Archived)
            .OrderBy(scene => scene.CreatedAt).ThenBy(scene => scene.Id)
            .Join(
                db.SceneVersions,
                scene => new { SceneId = scene.Id, Version = scene.CurrentPublishedVersion },
                version => new { version.SceneId, Version = (int?)version.Version },
                (scene, version) => new { scene.Id, version.ContentJson })
            .ToListAsync(cancellationToken);
        return ToolAnswer.Of(new
        {
            scenes = scenes.Select(scene => new { sceneId = scene.Id, content = new { SceneJson.Read<SceneFile>(scene.ContentJson).Name } }),
            choices = new
            {
                head = SceneContentRules.HeadItems,
                scarf = SceneContentRules.ScarfColors,
                backpack = SceneContentRules.BackpackColors,
                move = SceneContentRules.Moves,
                cheer = SceneContentRules.CheerKinds,
            },
            limits = new { friends = SceneContentRules.MaxFriends, bytesOfAllPictures = SceneContentRules.MaxPictureBytes },
            note = ToolAnswer.ContentNote,
        });
    }

    [ForArea(AiAreas.Scenes)]
    [McpServerTool(Name = "get_scene", Title = "Read a scene", ReadOnly = true, OpenWorld = false)]
    [Description("One published scene, in the form propose_scene takes.")]
    public async Task<CallToolResult> GetSceneAsync(
        [Description("From list_scenes.")] Guid sceneId,
        CancellationToken cancellationToken = default)
    {
        var published = await (
            from scene in db.Scenes.AsNoTracking()
            join version in db.SceneVersions
                on new { SceneId = scene.Id, Version = scene.CurrentPublishedVersion } equals new { version.SceneId, Version = (int?)version.Version }
            where scene.Id == sceneId && !scene.Archived
            select new { version.Version, version.ContentJson })
            .FirstOrDefaultAsync(cancellationToken);
        if (published is null)
        {
            return ToolAnswer.Problem(McpErrors.NotFound);
        }

        var file = SceneJson.Read<SceneFile>(published.ContentJson);
        return ToolAnswer.Of(new
        {
            sceneId,
            published.Version,
            content = new { file.Name, scene = SceneMapper.ToContent(file) },
            note = ToolAnswer.ContentNote,
        });
    }

    [ForArea(AiAreas.Scenes)]
    [McpServerTool(Name = "propose_scene", Title = "Propose a scene", Destructive = false, OpenWorld = false)]
    [Description("Proposes a new scene or a changed copy of one; the original stays. We check choices, numbers and file sizes, but not how it looks: "
        + "whether a card hides a friend on a phone or a wide screen is seen only in the editor, so tell the person to look there. "
        + "A person decides; list_my_work shows the decision.")]
    public Task<CallToolResult> ProposeSceneAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("At most 40 characters in each language.")] LocalizedTextInput name,
        [Description("As in get_scene: {schemaVersion: 1, background, outfit: {head, scarf, backpack}, "
            + "friends: [{id, image, place: {x, bottom, width}, phonePlace?, move, turn?, flip?}], cheer: {kind, crossing?}}. Places are percent of the screen.")] JsonElement scene,
        [Description("For a changed copy: the sceneId it comes from.")] Guid? copyOf = null,
        [Description("For a changed copy: version from get_scene.")] int? version = null,
        CancellationToken cancellationToken = default) =>
        proposals.CreateAsync(request.Caller(), "scene", new { name, scene, copyOf }, version?.ToString(CultureInfo.InvariantCulture), cancellationToken);
}
