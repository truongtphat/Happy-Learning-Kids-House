using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Paths;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DreamyLearn.Api.Tests.Integration;

// Every query of a family finds its rows through an index: a full search gets slower with each new family.
[Trait("Category", "Integration")]
[Collection("filled database")]
public sealed partial class QueryPlanTests(FilledDatabase database)
{
    private static readonly DateTimeOffset _playedAt = new(2026, 1, 1, 9, 0, 0, TimeSpan.Zero);

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task ReportsAFullSearch()
    {
        var query = new RecordedQuery("SELECT * FROM refresh_token WHERE created_at < now() - interval '9 years'", []);

        Assert.Equal(["refresh_token"], await FullSearchesAsync(query));
    }

    [Fact]
    public async Task FamilyRequestsUseAnIndex()
    {
        using var client = ApiTestClient.CreateAnonymousClient(database.App, handleCookies: false);
        using var parent = await ApiTestClient.RegisterAsync(database.App, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var register = await client.PostAsJsonAsync("/auth/register", ApiTestClient.RegisterBody(ApiTestClient.NewEmail()), Token);
        var refreshToken = ApiTestClient.RefreshTokenFrom(register);
        database.Recorder.Clear();

        using var refreshed = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", refreshToken);
        using var replayed = await ApiTestClient.PostWithRefreshCookieAsync(client, "/auth/refresh", refreshToken);
        using var created = await parent.PostAsJsonAsync("/paths", new PathRequest("Weekend", [ApiTestClient.PublishedLessonSlug]), Token);
        var path = await ApiTestClient.ReadAsync<PathResponse>(created);
        using var given = await parent.PutAsJsonAsync($"/children/{child.Id}/path", new GivePathRequest(path.Id), Token);
        await ApiTestClient.SyncAsync(parent, child.Id, since: null, ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 3, _playedAt));
        using var record = await parent.GetAsync($"/children/{child.Id}/lesson-record", Token);
        using var export = await parent.GetAsync("/account/export", Token);
        using var deleted = await parent.SendAsync(
            new HttpRequestMessage(HttpMethod.Delete, "/account") { Content = JsonContent.Create(new { password = ApiTestClient.Password }) },
            Token);

        Assert.Equal(HttpStatusCode.OK, refreshed.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, replayed.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, given.StatusCode);
        Assert.Equal(HttpStatusCode.OK, record.StatusCode);
        Assert.Equal(HttpStatusCode.OK, export.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        await AssertNoFullSearchAsync();
    }

    private async Task AssertNoFullSearchAsync()
    {
        var problems = new List<string>();
        var explained = 0;
        foreach (var query in database.Recorder.Queries.Where(CanBeExplained))
        {
            explained++;
            problems.AddRange((await FullSearchesAsync(query)).Select(table => $"{table}: {query.Text}"));
        }

        Assert.True(explained > 20, $"Only {explained} queries were checked.");
        Assert.Empty(problems);
    }

    // Saved rows arrive as several statements at once and are found by their key.
    private static bool CanBeExplained(RecordedQuery query) =>
        !query.Text.TrimStart().StartsWith("INSERT", StringComparison.Ordinal)
        && !query.Text.TrimEnd().TrimEnd(';').Contains(';', StringComparison.Ordinal);

    private Task<IReadOnlyList<string>> FullSearchesAsync(RecordedQuery query) =>
        ApiTestClient.QueryDatabaseAsync<IReadOnlyList<string>>(database.App, async db =>
        {
            await db.Database.OpenConnectionAsync(Token);
            await using var command = new NpgsqlCommand($"EXPLAIN {query.Text}", (NpgsqlConnection)db.Database.GetDbConnection());
            command.Parameters.AddRange(query.Parameters.Select(parameter => parameter.Clone()).ToArray());
            var plan = new List<string>();
            await using var reader = await command.ExecuteReaderAsync(Token);
            while (await reader.ReadAsync(Token))
            {
                plan.Add(reader.GetString(0));
            }

            return plan.Select(line => FullSearch().Match(line)).Where(match => match.Success).Select(match => match.Groups[1].Value).ToList();
        });

    // Only the tables that grow with families or lessons; reading a tiny table whole is the fastest way.
    [GeneratedRegex(@"Seq Scan on (refresh_token|progress_event|lesson_progress|lesson|child_profile|parent_account)\b")]
    private static partial Regex FullSearch();
}
