using System.ComponentModel;
using System.Text.Json;
using System.Text.Json.Serialization;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Proposals;
using DreamyLearn.Api.Features.Proposals.Kinds;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

[McpServerToolType]
public sealed class LevelTools(DreamyLearnDbContext db, ProposalService proposals, AiSignInOptions options)
{
    private const string Kind = "level";

    private static readonly JsonSerializerOptions _withoutEmpty = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    [ForArea(AiAreas.Lessons, AiAreas.Levels)]
    [McpServerTool(Name = "list_levels", Title = "List islands and levels", ReadOnly = true, OpenWorld = false)]
    [Description("The islands with their levels in order, and how many lessons each has. A level with contentLanguage teaches that language, and its questions are only in it.")]
    public async Task<CallToolResult> ListLevelsAsync(CancellationToken cancellationToken = default)
    {
        var islands = await db.Islands.AsNoTracking()
            .OrderBy(island => island.Sort).ThenBy(island => island.Slug)
            .Select(island => new
            {
                island.Slug,
                island.NameJson,
                island.Status,
                Levels = island.Levels
                    .OrderBy(level => level.Sort)
                    .Select(level => new { level.Id, level.Sort, level.TitleJson, level.ContentLanguage, Lessons = level.Lessons.Count })
                    .ToList(),
            })
            .ToListAsync(cancellationToken);
        return ToolAnswer.Of(new
        {
            islands = islands.Select(island => new
            {
                island = island.Slug,
                name = LocalizedTextJson.Parse(island.NameJson, $"island {island.Slug}"),
                isOpen = island.Status == IslandStatus.Live,
                orderMark = LevelProposal.MarkOf(island.Levels.Select(level => level.Id)),
                levels = island.Levels.Select(level => new
                {
                    levelId = level.Id,
                    number = level.Sort + 1,
                    title = LocalizedTextJson.Parse(level.TitleJson, $"level {level.Id}"),
                    level.ContentLanguage,
                    level.Lessons,
                }),
            }),
        });
    }

    [ForArea(AiAreas.Levels)]
    [McpServerTool(Name = "propose_level", Title = "Propose a level", Destructive = false, OpenWorld = false)]
    [Description("Proposes a new level at the end of an island, or a new order of its levels. Give either title or order. "
        + "Levels that have lessons keep their place. A person decides; list_my_work shows the decision.")]
    public async Task<CallToolResult> ProposeLevelAsync(
        RequestContext<CallToolRequestParams> request,
        [Description("The island, such as math.")] string island,
        [Description("For a new level: its title in both languages.")] LocalizedTextInput? title = null,
        [Description("For a new level that teaches one language: en or vi.")] string? contentLanguage = null,
        [Description("For a new order: the levelId of every level of the island.")] IReadOnlyList<Guid>? order = null,
        [Description("For a new order: orderMark from list_levels.")] string? orderMark = null,
        CancellationToken cancellationToken = default)
    {
        var caller = request.Caller();
        var content = JsonSerializer.SerializeToElement(new { island, title, contentLanguage, order }, _withoutEmpty);
        var result = await proposals.CreateAsync(new ProposalMaker(caller.StaffId, caller.Role, caller.Client), Kind, content, orderMark, cancellationToken);
        return ProposalAnswer.Of(result, options);
    }
}
