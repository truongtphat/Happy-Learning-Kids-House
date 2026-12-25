using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Proposals;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.Proposals;
using DreamyLearn.Api.Tests.Security;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Client;
using static DreamyLearn.Api.Tests.Mcp.Lessons.LessonToolData;

namespace DreamyLearn.Api.Tests.Mcp.Design;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class DesignToolsTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private static readonly string[] _designTools =
    [
        "find_pictures", "get_scene", "list_art_corner", "list_scenes", "propose_coloring_picture", "propose_crayons", "propose_idea", "propose_scene",
        "start_picture_upload", "update_proposal", "withdraw_proposal",
    ];

    private readonly TempMediaRoot _root = new();
    private McpTestHost _host = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => _host = await McpTestHost.StartAsync(factory, _root.Path);

    public async ValueTask DisposeAsync()
    {
        await _host.DisposeAsync();
        _root.Dispose();
    }

    [Fact]
    public async Task AColoringPictureGoesFromTheFileToTheReview()
    {
        var (_, tool) = await ContributorAsync(AiAreas.Coloring);
        var picture = await _host.UploadAsync(tool, "Coloring");

        var made = await tool.AskAsync("propose_coloring_picture", new { name = new { en = "Boat", vi = "Thuyền" }, theme = "sea", picture });
        var refused = await tool.AskAsync("propose_coloring_picture", new { name = new { en = "Boat", vi = "Thuyền" }, theme = "cars", picture = "other.webp" });

        var shown = await ReviewAsync(made);
        Assert.Equal(("coloring-picture", "Claude Code"), (shown.Proposal.Kind, shown.Proposal.MadeWith));
        Assert.Empty(shown.Problems);
        Assert.Equal(("Drawn for DreamyLearn", "Test Painter"), (Assert.Single(shown.Pictures).Source, shown.Pictures[0].DrawnWith));
        Assert.Equal(["invalid_theme"], CodesOf(refused));
    }

    [Fact]
    public async Task TheArtCornerShowsWhatChildrenHaveAndEveryBox()
    {
        await ArtCornerTables.EmptyAsync(factory.Services);
        using var library = new SceneClient(_host.Admin, _host.App);
        var file = await library.AddPictureAsync();
        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            var mediaId = await db.MediaAssets.Where(asset => asset.R2Key.EndsWith(file)).Select(asset => asset.Id).SingleAsync(Token);
            await ColoringPictures.AddAsync(db, new ArtName("Secret", "Bí mật"), "sea", mediaId, Token);
            var (shown, _) = await ColoringPictures.AddAsync(db, new ArtName("Fish", "Cá"), "sea", mediaId, Token);
            shown!.Shown = true;
            await db.SaveChangesAsync(Token);
            CrayonBox[] boxes = [new("bright", new ArtName("Bright", "Rực rỡ"), ["#d8433b"], true), new("later", new ArtName("Later", "Sau"), ["#123456"], false)];
            await ArtCornerEndpoints.SaveKitAsync(db, boxes, [12, 48], Token);
            return 0;
        });
        var (_, tool) = await ContributorAsync(AiAreas.Coloring);

        var corner = await tool.AskAsync("list_art_corner");
        var content = corner.GetProperty("content");
        var made = await tool.AskAsync("propose_crayons", new
        {
            boxes = content.GetProperty("boxes"),
            sizes = (List<int>)[10, 60],
            crayonsMark = corner.GetProperty("crayonsMark").GetString(),
        });

        Assert.Equal(["Fish"], content.GetProperty("pictures").EnumerateArray().Select(picture => picture.GetProperty("name").GetProperty("en").GetString()));
        Assert.Equal(["bright", "later"], content.GetProperty("boxes").EnumerateArray().Select(box => box.GetProperty("id").GetString()));
        Assert.False((await ReviewAsync(made)).HasNewerState);
        var wrong = await tool.AskAsync("propose_crayons", new { boxes = new[] { new { id = "a", name = new { en = "A", vi = "A" }, colors = (List<string>)["red"], shown = true } }, sizes = (List<int>)[5] });
        Assert.Equal(["invalid_color", "invalid_sizes"], CodesOf(wrong));
    }

    [Fact]
    public async Task ASceneIsReadChangedAndProposedAsACopy()
    {
        using var library = await SceneClient.SignInAsync(factory, _host.App);
        var published = await library.CreatePublishedAsync();
        var draft = await library.CreateAsync();
        var (_, tool) = await ContributorAsync(AiAreas.Scenes);
        var friend = await _host.UploadAsync(tool, "Friend");

        var listed = await tool.AskAsync("list_scenes");
        var read = await tool.AskAsync("get_scene", new { sceneId = published.Id });
        var scene = JsonNode.Parse(read.GetProperty("content").GetProperty("scene").GetRawText())!.AsObject();
        scene["friends"] = new JsonArray(new JsonObject
        {
            ["id"] = "duck",
            ["image"] = friend,
            ["place"] = new JsonObject { ["x"] = 20, ["bottom"] = 5, ["width"] = 12 },
            ["move"] = "swim",
        });
        var name = new { en = "Duck pond", vi = "Ao vịt" };
        var made = await tool.AskAsync("propose_scene", new { name, scene, copyOf = published.Id, version = read.GetProperty("version").GetInt32() });
        scene["outfit"]!["head"] = "crown";
        var wrong = await tool.AskAsync("propose_scene", new { name, scene });

        var ids = listed.GetProperty("scenes").EnumerateArray().Select(found => found.GetProperty("sceneId").GetGuid()).ToList();
        Assert.Contains(published.Id, ids);
        Assert.DoesNotContain(draft.Id, ids);
        Assert.Contains("straw-hat", listed.GetProperty("choices").GetProperty("head").EnumerateArray().Select(choice => choice.GetString()));
        Assert.Equal("not_found", await tool.CodeAsync("get_scene", new { sceneId = draft.Id }));
        var shown = await ReviewAsync(made);
        Assert.False(shown.HasNewerState);
        Assert.Empty(shown.Problems);
        Assert.Equal(2, shown.Pictures.Count);
        Assert.Equal(["invalid_scene"], CodesOf(wrong));
    }

    [Fact]
    public async Task AnIdeaIsChangedAndTakenBackByItsMakerOnly()
    {
        var (_, tool) = await ContributorAsync(AiAreas.Ideas);
        var (_, other) = await ContributorAsync(AiAreas.Ideas);
        var proposalId = IdOf(await tool.AskAsync("propose_idea", new { title = "A music island", text = "Children hear.\nThey play." }));
        var changed = new { title = "An island of sounds", text = "<b>Plain</b> text" };

        Assert.Equal("not_found", await other.CodeAsync("update_proposal", new { proposalId, content = changed }));
        Assert.Equal("not_found", await other.CodeAsync("withdraw_proposal", new { proposalId }));
        Assert.Null(await tool.CodeAsync("update_proposal", new { proposalId, content = changed }));
        Assert.Equal(["invalid_field"], CodesOf(await tool.AskAsync("update_proposal", new { proposalId, content = new { changed.title, changed.text, status = "accepted" } })));
        Assert.Equal("withdrawn", (await tool.AskAsync("withdraw_proposal", new { proposalId })).GetProperty("state").GetString());
        Assert.Equal("proposal_not_open", await tool.CodeAsync("update_proposal", new { proposalId, content = changed }));

        var stored = await ApiTestClient.QueryDatabaseAsync(factory, db => db.ContentProposals.AsNoTracking().SingleAsync(proposal => proposal.Id == proposalId, Token));
        Assert.Equal((changed.title, ProposalStatus.Withdrawn), (stored.Title, stored.Status));
    }

    [Fact]
    [Trait(Attack.Number, "C5")]
    public async Task AProposalOfAnAreaThatWasTakenAwayStaysAsItIs()
    {
        var (makerId, tool) = await ContributorAsync(AiAreas.Ideas);
        var proposalId = IdOf(await tool.AskAsync("propose_idea", new { title = "A", text = "B" }));
        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            (await db.StaffUsers.SingleAsync(staff => staff.Id == makerId, Token)).Areas = [AiAreas.Pictures];
            return await db.SaveChangesAsync(Token);
        });

        Assert.Equal("area_missing", await tool.CodeAsync("update_proposal", new { proposalId, content = ProposalExamples.Idea() }));
        Assert.Null(await tool.CodeAsync("withdraw_proposal", new { proposalId }));
    }

    [Theory]
    [Trait(Attack.Number, "C5")]
    [InlineData(AiAreas.Coloring, new[] { "list_art_corner", "propose_coloring_picture", "propose_crayons" })]
    [InlineData(AiAreas.Scenes, new[] { "get_scene", "list_scenes", "propose_scene" })]
    [InlineData(AiAreas.Ideas, new[] { "propose_idea" })]
    [InlineData(AiAreas.Pictures, new string[0])]
    public async Task AnAreaOpensOnlyItsTools(string area, string[] expected)
    {
        string[] forEveryone = ["find_pictures", "start_picture_upload", "update_proposal", "withdraw_proposal"];
        var (staffId, tool) = await ContributorAsync(area);

        var listed = (await tool.ListToolsAsync(cancellationToken: Token)).Select(found => found.Name).ToList();

        Assert.Equal(expected.Concat(forEveryone).Order(StringComparer.Ordinal), _designTools.Where(listed.Contains));
        foreach (var name in _designTools.Except(listed))
        {
            Assert.Equal("area_missing", await tool.CodeAsync(name, McpSamples.For(name, staffId)[0]));
        }
    }

    private static Guid IdOf(JsonElement answer) => answer.GetProperty("id").GetGuid();

    private async Task<(Guid Id, McpClient Tool)> ContributorAsync(string area)
    {
        var (id, studio, tool) = await _host.ConnectAsync(StaffRole.Contributor, areas: area);
        studio.Dispose();
        return (id, tool);
    }

    private async Task<ProposalResponse> ReviewAsync(JsonElement made) =>
        (await _host.Admin.GetFromJsonAsync<ProposalResponse>($"/staff/proposals/{IdOf(made)}", Token))!;
}
