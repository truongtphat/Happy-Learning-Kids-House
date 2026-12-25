using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Security;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Client;

namespace DreamyLearn.Api.Tests.Mcp;

/// <summary>Every tool with every kind of access.</summary>
[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class ToolAccessTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private const string AreaMissing = "area_missing";

    private static readonly IReadOnlyList<string> _allTools = McpToolNames.All();

    private static readonly string[] _forEveryone = ["get_guide", "list_my_work", "update_proposal", "withdraw_proposal"];

    private static readonly string[] _forScenes =
        [.. _forEveryone, "find_pictures", "get_scene", "list_scenes", "propose_scene", "start_picture_upload"];

    private McpTestHost _host = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => _host = await McpTestHost.StartAsync(factory);

    public ValueTask DisposeAsync() => _host.DisposeAsync();

    [Fact]
    [Trait(Attack.Number, "C5")]
    public async Task EachPersonReachesExactlyTheToolsOfTheirAreas()
    {
        var (_, adminStudio, admin) = await _host.ConnectAsync(StaffRole.Admin);
        var (_, everywhereStudio, everywhere) = await _host.ConnectAsync(StaffRole.Contributor, areas: [.. AiAreas.All]);
        var (_, scenesStudio, scenes) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Scenes);
        var (_, guest) = await _host.AddGuestAsync();
        using var _ = adminStudio;
        using var __ = everywhereStudio;
        using var ___ = scenesStudio;

        Assert.Equal(_allTools.Order(StringComparer.Ordinal), await ReachedAsync(admin));
        Assert.Equal(_allTools.Order(StringComparer.Ordinal), await ReachedAsync(everywhere));
        Assert.Equal(_forScenes.Order(StringComparer.Ordinal), await ReachedAsync(scenes));
        Assert.Equal(_forScenes.Order(StringComparer.Ordinal), await ReachedAsync(guest));
    }

    [Fact]
    [Trait(Attack.Number, "C5")]
    public async Task WhoeverLosesTheLastAreaReachesNoTool()
    {
        var (id, studio, person) = await _host.ConnectAsync(StaffRole.Author, areas: AiAreas.Lessons);
        using var _ = studio;
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.StaffUsers
            .Where(staff => staff.Id == id)
            .ExecuteUpdateAsync(set => set.SetProperty(staff => staff.Areas, Array.Empty<string>()), Token));

        await AssertAllStoppedAsync(person, HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task APausedPersonReachesNoTool()
    {
        var (id, studio, person) = await _host.ConnectAsync(StaffRole.Contributor, areas: [.. AiAreas.All]);
        using var _ = studio;
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.StaffUsers
            .Where(staff => staff.Id == id)
            .ExecuteUpdateAsync(set => set.SetProperty(staff => staff.AccessState, AccessState.Paused), Token));

        await AssertAllStoppedAsync(person, HttpStatusCode.Forbidden);
    }

    [Fact]
    public async Task ADisconnectedToolReachesNoTool()
    {
        var (_, studio, person) = await _host.ConnectAsync(StaffRole.Contributor, areas: [.. AiAreas.All]);
        using var _ = studio;
        var connection = Assert.Single((await studio.GetFromJsonAsync<List<AiConnectionResponse>>("/staff/ai-connections", Token))!);
        using var ended = await studio.DeleteAsync($"/staff/ai-connections/{connection.Id}", Token);
        Assert.Equal(HttpStatusCode.NoContent, ended.StatusCode);

        await AssertAllStoppedAsync(person, HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task AnEndedGuestReachesNoTool()
    {
        var added = await AiAccessClient.AddGuestAsync(_host.Admin);
        var guest = await _host.OpenAsync("/mcp/guest", added.Key, "test");
        using var ended = await _host.Admin.DeleteAsync($"/staff/ai-access/guests/{added.Id}", Token);
        Assert.True(ended.IsSuccessStatusCode);

        await AssertAllStoppedAsync(guest, HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task SwitchedOffNobodyReachesATool()
    {
        var (_, adminStudio, admin) = await _host.ConnectAsync(StaffRole.Admin);
        var (_, guest) = await _host.AddGuestAsync();
        using var _ = adminStudio;
        await AiAccessClient.SetAsync(_host.Admin, accessOn: false, requestsOn: false);

        await AssertAllStoppedAsync(admin, HttpStatusCode.Forbidden);
        await AssertAllStoppedAsync(guest, HttpStatusCode.Unauthorized);
    }

    private static async Task<List<string>> ReachedAsync(McpClient tool)
    {
        var reached = new List<string>();
        foreach (var name in _allTools)
        {
            if (await tool.CodeAsync(name, McpSamples.For(name, Guid.NewGuid())[^1]) != AreaMissing)
            {
                reached.Add(name);
            }
        }

        reached.Sort(StringComparer.Ordinal);
        return reached;
    }

    private static async Task AssertAllStoppedAsync(McpClient tool, HttpStatusCode expected)
    {
        foreach (var name in _allTools)
        {
            var stopped = await Assert.ThrowsAsync<HttpRequestException>(() => tool.CodeAsync(name, McpSamples.For(name, Guid.NewGuid())[^1]));
            Assert.Equal(expected, stopped.StatusCode);
        }
    }
}
