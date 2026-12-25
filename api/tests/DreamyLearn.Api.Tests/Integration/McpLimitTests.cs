using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Mcp;
using DreamyLearn.Api.Features.Mcp.Usage;
using DreamyLearn.Api.Features.Proposals;
using DreamyLearn.Api.Tests.Mcp;
using DreamyLearn.Api.Tests.Proposals;
using DreamyLearn.Api.Tests.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using ModelContextProtocol.Client;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class McpLimitTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private McpTestHost _host = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync()
    {
        _host = await McpTestHost.StartAsync(factory);
        await ForgetCallsAsync();
    }

    // The limit for everybody together would also stop the tests that run after these.
    public async ValueTask DisposeAsync()
    {
        await ForgetCallsAsync();
        await _host.DisposeAsync();
    }

    [Fact]
    [Trait(Attack.Number, "E1")]
    public async Task ManyCallsAtOnceStayWithinTheLimit()
    {
        var (_, guest) = await _host.AddGuestAsync();

        var codes = await Task.WhenAll(Enumerable.Range(0, CallLimits.PerMinute + 20).Select(_ => guest.CodeAsync("get_guide")));

        Assert.Equal(CallLimits.PerMinute, codes.Count(code => code is null));
        Assert.Equal(20, codes.Count(code => code == "limit_reached"));
        _host.Clock.Now += TimeSpan.FromMinutes(1);
        Assert.Null(await guest.CodeAsync("get_guide"));
    }

    [Fact]
    [Trait(Attack.Number, "E2")]
    public async Task EverybodyTogetherHasALimitButTheAdminDoesNotSufferFromIt()
    {
        var (_, guest) = await _host.AddGuestAsync();
        var (_, studio, admin) = await _host.ConnectAsync(StaffRole.Admin);
        using var _ = studio;
        await SetDayAsync(Guid.Empty, CallLimits.PerDayOfAllTogether - 1);

        Assert.Null(await guest.CodeAsync("get_guide"));
        Assert.Equal("day_limit_reached", await guest.CodeAsync("get_guide"));
        Assert.Null(await admin.CodeAsync("get_guide"));
        // A second guest starts with nothing left.
        Assert.Equal("day_limit_reached", await (await _host.AddGuestAsync()).Tool.CodeAsync("get_guide"));
        _host.Clock.Now += TimeSpan.FromDays(1);
        Assert.Null(await guest.CodeAsync("get_guide"));
    }

    [Fact]
    [Trait(Attack.Number, "E2")]
    public async Task ASecondConnectionOfAPersonSharesTheDay()
    {
        var (id, studio, first) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Ideas);
        using var _ = studio;
        using var tool = new AiToolClient(_host.App);
        await using var second = await _host.OpenAsync("/mcp", (await tool.ConnectAsync(studio)).Access, "test");
        await SetDayAsync(id, CallLimits.PerDay - 1);

        Assert.Null(await first.CodeAsync("get_guide"));
        Assert.Equal("day_limit_reached", await second.CodeAsync("get_guide"));
    }

    [Fact]
    [Trait(Attack.Number, "E3")]
    public async Task CallsThatFailCountToo()
    {
        var (_, guest) = await _host.AddGuestAsync();
        for (var call = 0; call < CallLimits.PerMinute; call++)
        {
            Assert.Equal("invalid_arguments", await guest.CodeAsync("list_my_work"));
        }

        Assert.Equal("limit_reached", await guest.CodeAsync("get_guide"));
    }

    [Fact]
    [Trait(Attack.Number, "E3")]
    public async Task ManyRefusedCallsPauseTheConnection()
    {
        var added = await AiAccessClient.AddGuestAsync(_host.Admin);
        var guest = await _host.OpenAsync("/mcp/guest", added.Key, "test");
        var answers = await Task.WhenAll(Enumerable.Range(0, CallLimits.RefusedUntilPause).Select(_ => guest.CodeAsync("for_lessons")));

        Assert.All(answers, answer => Assert.Equal("area_missing", answer));
        Assert.Equal("connection_paused", await guest.CodeAsync("get_guide"));
        Assert.Equal(1, await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.SecurityEvents.CountAsync(entry => entry.StaffId == added.Id && entry.Kind == SecurityEvents.AiToolPaused, Token)));
        _host.Clock.Now += TimeSpan.FromMinutes(21);
        Assert.Null(await guest.CodeAsync("get_guide"));
    }

    [Fact]
    [Trait(Attack.Number, "E1")]
    public async Task WithoutCountingNothingRunsAndWithoutRecordingEverythingDoes()
    {
        var (_, guest) = await _host.AddGuestAsync();
        try
        {
            await RightsAsync("REVOKE INSERT ON ai_call FROM dreamylearn_mcp");
            Assert.Null(await guest.CodeAsync("get_guide"));
            await RightsAsync("REVOKE UPDATE ON ai_call_count FROM dreamylearn_mcp");
            Assert.Equal("try_again_later", await guest.CodeAsync("get_guide"));
        }
        finally
        {
            await ApiTestClient.QueryDatabaseAsync(factory, async db =>
            {
                await McpLoginCommand.PrepareAsync(db, factory.McpConnectionString, Token);
                return 0;
            });
        }

        Assert.Null(await guest.CodeAsync("get_guide"));
    }

    [Fact]
    [Trait(Attack.Number, "E4")]
    [Trait(Attack.Number, "E6")]
    public async Task TheNameOfTheToolComesFromTheConnection()
    {
        var (personId, studio, person) = await _host.ConnectAsync(StaffRole.Contributor, "Something Else", AiAreas.Ideas);
        var (_, guest) = await _host.AddGuestAsync("=Claude <b>Code</b>");
        using var _ = studio;
        await person.AskAsync("get_guide");
        await guest.AskAsync("get_guide");

        var totals = (await UsageAsync(_host.Admin)).Totals;

        Assert.Equal(("Claude Code", false), Only(totals.Where(total => total.PersonId == personId)));
        Assert.Contains(totals, total => total is { Client: "Claude bCodeb", IsSaidByTool: true });
    }

    [Fact]
    public async Task NumbersAddUpAndHoldNoWords()
    {
        const string Marker = "words-nobody-may-find";
        var (personId, studio, person) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Ideas);
        using var _ = studio;
        Assert.Null(await person.CodeAsync("get_guide"));
        Assert.Equal("not_found", await person.CodeAsync("get_guide", new { name = Marker }));
        Assert.Equal("area_missing", await person.CodeAsync("for_lessons"));
        Assert.Equal("unknown_tool", await person.CodeAsync(Marker));
        Assert.Equal("internal_error", await person.CodeAsync("crash", new { text = Marker }));

        var own = await UsageAsync(studio);

        var guide = Assert.Single(own.Totals, total => total.Tool == "get_guide");
        Assert.Equal((2, 1, 0, 0), (guide.Calls, guide.Problems, guide.Refused, guide.Failed));
        Assert.Equal((5, 1, 2, 1), (own.Totals.Sum(total => total.Calls), own.Totals.Sum(total => total.Problems), own.Totals.Sum(total => total.Refused), own.Totals.Sum(total => total.Failed)));
        Assert.Equal(["area_missing", "internal_error", "not_found", "unknown_tool"], own.Problems.Select(problem => problem.Code).Order(StringComparer.Ordinal));
        Assert.All(own.Totals, total => Assert.Equal(personId, total.PersonId));
        var stored = await ApiTestClient.QueryDatabaseAsync(factory, async db =>
            string.Join('\n', await db.Database.SqlQuery<string>($"SELECT ai_call::text AS \"Value\" FROM ai_call UNION ALL SELECT ai_usage_day::text FROM ai_usage_day").ToListAsync(Token)));
        Assert.DoesNotContain(Marker, stored, StringComparison.Ordinal);
    }

    [Fact]
    [Trait(Attack.Number, "E5")]
    public async Task TakingBackWorkDoesNotMakeTheNumbersBetter()
    {
        var (_, studio, person) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Ideas);
        using var _ = studio;
        var ids = new List<Guid>();
        foreach (var title in new[] { "Good", "Bad", "Taken back", "Waiting" })
        {
            ids.Add((await person.AskAsync("propose_idea", new { title, text = "Text" })).GetProperty("id").GetGuid());
        }

        Assert.Null(await person.CodeAsync("update_proposal", new { proposalId = ids[0], content = new { title = "Good", text = "Better" } }));
        await person.AskAsync("withdraw_proposal", new { proposalId = ids[2] });
        var good = await _host.Admin.GetFromJsonAsync<ProposalResponse>($"/staff/proposals/{ids[0]}", Token);
        using var ownDecision = await studio.PostAsJsonAsync($"/staff/proposals/{ids[1]}/accept", new { good!.ContentHash }, Token);
        using var accepted = await _host.Admin.PostAsJsonAsync($"/staff/proposals/{ids[0]}/accept", new { good.ContentHash }, Token);
        using var declined = await _host.Admin.PostAsJsonAsync($"/staff/proposals/{ids[1]}/decline", new { note = "No" }, Token);

        Assert.Equal((HttpStatusCode.Forbidden, HttpStatusCode.OK, HttpStatusCode.OK), (ownDecision.StatusCode, accepted.StatusCode, declined.StatusCode));
        var work = Assert.Single((await UsageAsync(studio)).Work);
        Assert.Equal((4, 1, 1, 1, 1, 2), (work.Made, work.Accepted, work.Declined, work.Withdrawn, work.Waiting, work.Rounds));
    }

    [Fact]
    public async Task TheFirstProblemOfTheContentIsCounted()
    {
        var (_, studio, person) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Ideas);
        using var _ = studio;
        await person.AskAsync("propose_idea", new { title = " ", text = "Text" });

        Assert.Equal(new UsageProblem("propose_idea", "invalid_text", 1), Assert.Single((await UsageAsync(studio)).Problems));
    }

    [Fact]
    [Trait(Attack.Number, "C2")]
    public async Task OthersSeeOnlyTheirOwnNumbers()
    {
        var (firstId, firstStudio, first) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Ideas);
        var (secondId, secondStudio, second) = await _host.ConnectAsync(StaffRole.Author, areas: AiAreas.Ideas);
        using var _ = firstStudio;
        using var __ = secondStudio;
        await first.AskAsync("get_guide");
        await second.AskAsync("get_guide");

        Assert.All((await UsageAsync(firstStudio)).Totals, total => Assert.Equal(firstId, total.PersonId));
        Assert.Equal(secondId, Assert.Single((await UsageAsync(secondStudio)).Totals).PersonId);
        Assert.Superset(new HashSet<Guid> { firstId, secondId }, (await UsageAsync(_host.Admin)).Totals.Select(total => total.PersonId).ToHashSet());
        using var tooLong = await _host.Admin.GetAsync("/staff/ai-usage?from=2024-01-01&to=2026-01-01", Token);
        Assert.Equal(HttpStatusCode.BadRequest, tooLong.StatusCode);
    }

    [Fact]
    public async Task OldNumbersAreDeleted()
    {
        var (id, studio, tool) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Ideas);
        using var _ = studio;
        await tool.AskAsync("get_guide");

        Assert.Equal((1, 1, true), await AfterAsync(TimeSpan.FromDays(1)));
        Assert.Equal((0, 1, false), await AfterAsync(TimeSpan.FromDays(91)));
        Assert.Equal((0, 0, false), await AfterAsync(TimeSpan.FromDays(402)));

        async Task<(int Calls, int Days, bool HasCounts)> AfterAsync(TimeSpan time) => await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            await UsageCleanup.DeleteOldAsync(db, _host.Clock.Now + time, Token);
            return (await db.AiCalls.CountAsync(call => call.StaffId == id, Token),
                await db.AiUsageDays.CountAsync(total => total.StaffId == id, Token),
                await db.AiCallCounts.AnyAsync(count => count.Who == id, Token));
        });
    }

    private static (string Client, bool IsSaid) Only(IEnumerable<UsageTotal> totals)
    {
        var total = Assert.Single(totals);
        return (total.Client, total.IsSaidByTool);
    }

    private static async Task<UsageResponse> UsageAsync(HttpClient studio) => (await studio.GetFromJsonAsync<UsageResponse>("/staff/ai-usage", Token))!;

    private Task<int> ForgetCallsAsync() => ApiTestClient.QueryDatabaseAsync(factory, db => db.AiCallCounts.ExecuteDeleteAsync(Token));

    private Task<int> SetDayAsync(Guid who, int calls) => ApiTestClient.QueryDatabaseAsync(factory, db =>
    {
        db.AiCallCounts.Add(new AiCallCount { Who = who, Window = AiCountWindow.Day, StartsAt = new DateTimeOffset(_host.Clock.Now.UtcDateTime.Date, TimeSpan.Zero), Calls = calls });
        return db.SaveChangesAsync(Token);
    });

    private Task<int> RightsAsync(string sql) => ApiTestClient.QueryDatabaseAsync(factory, db =>
#pragma warning disable EF1002
        db.Database.ExecuteSqlRawAsync(sql, Token));
#pragma warning restore EF1002
}
