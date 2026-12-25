using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Media.Uploads;
using DreamyLearn.Api.Features.StaffAuth.SecondStep;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Mcp;
using DreamyLearn.Api.Tests.Mcp.Design;
using DreamyLearn.Api.Tests.Media.Pictures;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol;
using ModelContextProtocol.Client;
using Npgsql;

namespace DreamyLearn.Api.Tests.Security;

// Access ends while calls are running: whatever the admin saw as "off" must stay without any later change.
[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class EndedAccessTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private const string Switch = "main switch";
    private const string Pause = "pause";
    private const string Disconnect = "disconnect";
    private const string EndKey = "end key";

    // A person may have 30 open proposals; more calls would hide a late one.
    private const int CallsInARace = 25;
    private const int Rounds = 5;

    private readonly TempMediaRoot _root = new();
    private McpTestHost _host = null!;

    public static TheoryData<string> Endings => [Switch, Pause, Disconnect, EndKey];

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => _host = await McpTestHost.StartAsync(factory, _root.Path);

    public async ValueTask DisposeAsync()
    {
        await _host.DisposeAsync();
        _root.Dispose();
    }

    [Theory]
    [Trait(Attack.Number, "C4")]
    [MemberData(nameof(Endings))]
    public async Task ACallThatWasLetInSavesNothingAfterTheEnd(string ending)
    {
        var (id, tool) = await StartAsync(ending);
        await using var _ = tool;
        await using var admin = await LockAsync("pg_advisory_lock");

        var call = tool.CodeAsync("propose_idea", Idea());
        await WaitForSomeoneWaitingAsync();
        await EndInDatabaseAsync(ending, id);
        await admin.CloseAsync();

        Assert.Equal("area_missing", await call);
        Assert.Equal(0, await CountAsync(id));
    }

    [Fact]
    [Trait(Attack.Number, "C4")]
    public async Task AnUploadThatWasLetInSavesNothingAfterTheEnd()
    {
        var (id, tool) = await StartAsync(Pause);
        await using var _ = tool;
        var address = await tool.AddressAsync();
        await using var admin = await LockAsync("pg_advisory_lock");

        var sending = _host.SendAsync(address, PictureSamples.Figure());
        await WaitForSomeoneWaitingAsync();
        await EndInDatabaseAsync(Pause, id);
        await admin.CloseAsync();

        using var answer = await sending;
        Assert.Equal(HttpStatusCode.BadRequest, answer.StatusCode);
        Assert.Equal([PictureUploads.AddressNotValid], await ApiTestClient.ErrorCodesAsync(answer));
        Assert.Equal(0, await ApiTestClient.QueryDatabaseAsync(factory, db => db.MediaAssets.CountAsync(asset => asset.OwnerId == id, Token)));
    }

    [Theory]
    [Trait(Attack.Number, "C4")]
    [MemberData(nameof(Endings))]
    public async Task EndingWaitsForTheCallsThatAreSaving(string ending)
    {
        var (id, tool) = await StartAsync(ending);
        await using var _ = tool;

        await AssertWaitsForSavingAsync(() => EndAsync(ending, id));
    }

    [Fact]
    [Trait(Attack.Number, "C4")]
    public async Task ACopiedCodeEndsTheConnectionOnlyAfterTheCallsThatAreSaving()
    {
        using var person = await StaffTestAccounts.SignInAsync(_host.App, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));
        using var tool = new AiToolClient(_host.App);
        var code = await tool.CodeAsync(person);
        using var owner = await tool.ExchangeAsync(code);
        Assert.Equal(HttpStatusCode.OK, owner.StatusCode);

        await AssertWaitsForSavingAsync(async () =>
        {
            using var copy = await tool.ExchangeAsync(code);
            Assert.Equal(HttpStatusCode.BadRequest, copy.StatusCode);
        });
    }

    [Fact]
    [Trait(Attack.Number, "C4")]
    public async Task ASecondStepEndsAccessOnlyAfterTheCallsThatAreSaving()
    {
        var account = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var person = await StaffTestAccounts.SignInAsync(factory, account);
        using var start = await person.PostAsJsonAsync("/staff/second-step/setup", new { }, Token);
        var secret = SecondStepTests.FromBase32((await ApiTestClient.ReadAsync<SecondStepSetupResponse>(start)).Secret);

        await AssertWaitsForSavingAsync(async () =>
        {
            using var confirm = await person.PostAsJsonAsync("/staff/second-step/setup/confirm", new { code = SecondStepTests.CurrentCode(secret) }, Token);
            Assert.Equal(HttpStatusCode.OK, confirm.StatusCode);
        });
        await AssertWaitsForSavingAsync(async () => Assert.Equal(0, await ResetSecondStepCommand.RunAsync(factory.Services, account.Email)));
    }

    [Theory]
    [Trait(Attack.Number, "C4")]
    [MemberData(nameof(Endings))]
    public async Task NothingIsSavedOnceTheAdminHasTheAnswer(string ending)
    {
        var saved = 0;
        for (var round = 0; round < Rounds; round++)
        {
            await AiAccessClient.SetAsync(_host.Admin, accessOn: true, requestsOn: false);
            var (id, tool) = await StartAsync(ending);
            await using var _ = tool;

            var calls = Enumerable.Range(0, CallsInARace).Select(_ => TryAsync(tool)).ToList();
            // Each round ends at another point, always while calls are running.
            await WaitForSavedAsync(id, atLeast: round + 1);
            await EndAsync(ending, id);
            var atTheEnd = await CountAsync(id);
            await Task.WhenAll(calls);

            Assert.Equal(atTheEnd, await CountAsync(id));
            saved += atTheEnd;
        }

        // Otherwise no call was running when the access ended, and this showed nothing.
        Assert.InRange(saved, 1, (Rounds * CallsInARace) - 1);
    }

    private static object Idea() => new { title = "A music island", text = "Children hear and play." };

    private static async Task TryAsync(McpClient tool)
    {
        try
        {
            await tool.CodeAsync("propose_idea", Idea());
        }
        catch (Exception exception) when (exception is HttpRequestException or McpException)
        {
            // Refused at the door, because the access had ended already.
        }
    }

    private async Task AssertWaitsForSavingAsync(Func<Task> endAsync)
    {
        await using var saving = await LockAsync("pg_advisory_lock_shared");

        var end = endAsync();
        await WaitForSomeoneWaitingAsync();
        Assert.False(end.IsCompleted);
        await saving.CloseAsync();

        await end;
    }

    private async Task<(Guid Id, McpClient Tool)> StartAsync(string ending)
    {
        if (ending == EndKey)
        {
            var guest = await AiAccessClient.AddGuestAsync(_host.Admin);
            await ApiTestClient.QueryDatabaseAsync(factory, db => db.StaffUsers.Where(staff => staff.Id == guest.Id)
                .ExecuteUpdateAsync(set => set.SetProperty(staff => staff.Areas, AiAreas.All.ToArray()), Token));
            return (guest.Id, await _host.OpenAsync(GuestKeyAuthentication.Address, guest.Key, "test"));
        }

        var (id, studio, tool) = await _host.ConnectAsync(StaffRole.Contributor, areas: [.. AiAreas.All]);
        studio.Dispose();
        return (id, tool);
    }

    private async Task EndAsync(string ending, Guid id)
    {
        using var response = ending switch
        {
            Switch => await _host.Admin.PutAsJsonAsync("/staff/ai-access/settings", new { accessOn = false, requestsOn = false }, Token),
            Pause => await _host.Admin.PatchAsJsonAsync($"/staff/ai-access/people/{id}", new { paused = true }, Token),
            Disconnect => await _host.Admin.DeleteAsync($"/staff/ai-connections/{await ConnectionOfAsync(id)}", Token),
            _ => await _host.Admin.DeleteAsync($"/staff/ai-access/guests/{id}", Token),
        };
        Assert.True(response.IsSuccessStatusCode, $"{ending}: {response.StatusCode}");
    }

    private Task<int> EndInDatabaseAsync(string ending, Guid id) => ApiTestClient.QueryDatabaseAsync(factory, db => ending switch
    {
        Switch => db.AiSettings.ExecuteUpdateAsync(set => set.SetProperty(settings => settings.AccessOn, false), Token),
        Pause => db.StaffUsers.Where(staff => staff.Id == id)
            .ExecuteUpdateAsync(set => set.SetProperty(staff => staff.AccessState, AccessState.Paused), Token),
        Disconnect => AiConnections.EndAllOfAsync(db, id, Token),
        _ => db.GuestKeys.Where(key => key.StaffId == id)
            .ExecuteUpdateAsync(set => set.SetProperty(key => key.EndedAt, DateTimeOffset.UtcNow), Token),
    });

    private Task<Guid> ConnectionOfAsync(Guid id)
    {
        var subject = id.ToString();
        return ApiTestClient.QueryDatabaseAsync(factory, db =>
            AiConnections.Open(db).Where(connection => connection.Subject == subject).Select(connection => connection.Id).SingleAsync(Token));
    }

    private Task<int> CountAsync(Guid id) =>
        ApiTestClient.QueryDatabaseAsync(factory, db => db.ContentProposals.CountAsync(proposal => proposal.StaffId == id, Token));

    // Stands for an admin or a call that is in the middle of its work. Closing the connection lets the others go on.
    private async Task<NpgsqlConnection> LockAsync(string function)
    {
        var settings = new NpgsqlConnectionStringBuilder(await ApiTestClient.QueryDatabaseAsync(factory, db => Task.FromResult(db.Database.GetConnectionString())))
        {
            Pooling = false,
        };
        var connection = new NpgsqlConnection(settings.ConnectionString);
        await connection.OpenAsync(Token);
        await using var command = connection.CreateCommand();
        command.CommandText = function == "pg_advisory_lock" ? "SELECT pg_advisory_lock(16, 1)" : "SELECT pg_advisory_lock_shared(16, 1)";
        await command.ExecuteNonQueryAsync(Token);
        return connection;
    }

    private async Task WaitForSomeoneWaitingAsync()
    {
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(Token);
        limit.CancelAfter(TimeSpan.FromSeconds(10));
        while (await ApiTestClient.QueryDatabaseAsync(factory, CountWaitingAsync) == 0)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(20), limit.Token);
        }
    }

    private async Task WaitForSavedAsync(Guid id, int atLeast)
    {
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(Token);
        limit.CancelAfter(TimeSpan.FromSeconds(30));
        while (await CountAsync(id) < atLeast)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(2), limit.Token);
        }
    }

    private static Task<int> CountWaitingAsync(DreamyLearnDbContext db) => db.Database
        .SqlQuery<int>($"SELECT count(*)::int AS \"Value\" FROM pg_locks WHERE locktype = 'advisory' AND classid = 16 AND objid = 1 AND NOT granted")
        .SingleAsync(Token);
}
