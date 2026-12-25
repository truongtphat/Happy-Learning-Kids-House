using System.ComponentModel;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Proposals.Kinds;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Design;

[McpServerToolType]
public sealed class ArtCornerTools(DreamyLearnDbContext db, ProposalWriter proposals)
{
    [ForArea(AiAreas.Coloring)]
    [McpServerTool(Name = "list_art_corner", Title = "List the Art corner", ReadOnly = true, OpenWorld = false)]
    [Description("The coloring pictures children have, the crayon boxes and sizes, and the themes a picture can have.")]
    public async Task<CallToolResult> ListArtCornerAsync(CancellationToken cancellationToken = default)
    {
        var stored = await ArtCornerStore.ReadAsync(db, cancellationToken);
        return ToolAnswer.Of(new
        {
            themes = ArtCornerRules.Themes,
            content = new
            {
                pictures = ArtCornerStore.ToFile(stored).Pictures.Select(picture => new { picture.Name, picture.Theme }),
                // Hidden boxes too: a proposal replaces all of them, and one that is left out would be gone.
                stored.Boxes,
                stored.Sizes,
            },
            crayonsMark = CrayonsProposal.MarkOf(stored.Kit?.UpdatedAt),
            note = ToolAnswer.ContentNote,
        });
    }

    [ForArea(AiAreas.Coloring)]
    [McpServerTool(Name = "propose_coloring_picture", Title = "Propose a coloring picture", Destructive = false, OpenWorld = false)]
    [Description("Proposes one coloring picture. Upload it first with start_picture_upload and use Coloring. A person decides; list_my_work shows the decision.")]
    public Task<CallToolResult> ProposeColoringPictureAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("At most 40 characters in each language.")] LocalizedTextInput name,
        [Description("One of the themes from list_art_corner.")] string theme,
        [Description("The file name from the upload or from find_pictures.")] string picture,
        CancellationToken cancellationToken = default) =>
        proposals.CreateAsync(request.Caller(), "coloring-picture", new { name, theme, picture }, basedOn: null, cancellationToken);

    [ForArea(AiAreas.Coloring)]
    [McpServerTool(Name = "propose_crayons", Title = "Propose crayons", Destructive = false, OpenWorld = false)]
    [Description("Proposes all crayon boxes and sizes together. Start from list_art_corner and send every box you want to keep, also hidden ones. "
        + "A person decides; list_my_work shows the decision.")]
    public Task<CallToolResult> ProposeCrayonsAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("At most 6: {id, name: {en, vi}, colors: [\"#a1b2c3\"], shown}. At most 12 colors in a box.")] JsonElement boxes,
        [Description("2 to 6 sizes from 6 to 180, the smallest first.")] IReadOnlyList<int> sizes,
        [Description("crayonsMark from list_art_corner.")] string? crayonsMark = null,
        CancellationToken cancellationToken = default) =>
        proposals.CreateAsync(request.Caller(), "crayons", new { boxes, sizes }, crayonsMark, cancellationToken);
}
