using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class MetricsTests(PostgresApiFactory factory)
{
    private static readonly DateOnly _today = DateOnly.FromDateTime(DateTime.UtcNow);

    [Fact]
    public async Task AnonymousCountsAreAddedUp()
    {
        await PostAsync("lesson_start", 2, HttpStatusCode.NoContent);
        await PostAsync("lesson_start", 3, HttpStatusCode.NoContent);

        var row = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.MetricCounters.AsNoTracking().SingleAsync(counter => counter.Name == "lesson_start"));
        Assert.Equal(5, row.Count);
        Assert.Equal(string.Empty, row.Bucket);
    }

    [Fact]
    public async Task InvalidMetricsReturn400AndStoreNothing()
    {
        using var response = await PostAsync("page_view", 1, HttpStatusCode.BadRequest);

        Assert.Equal(["invalid_metrics"], await ApiTestClient.ErrorCodesAsync(response));
        Assert.False(await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.MetricCounters.AnyAsync(counter => counter.Name == "page_view")));
    }

    [Fact]
    public async Task RowsPastRetentionAreDeleted()
    {
        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            db.MetricCounters.AddRange(OldRow(-401), OldRow(-400));
            return await db.SaveChangesAsync();
        });

        await PostAsync("session_start", 1, HttpStatusCode.NoContent);

        var keptDays = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.MetricCounters.Where(counter => counter.Name == "lesson_complete").Select(counter => counter.Day).ToListAsync());
        Assert.Equal([_today.AddDays(-400)], keptDays);
    }

    private static MetricCounter OldRow(int offsetDays) => new()
    {
        Day = _today.AddDays(offsetDays),
        Name = "lesson_complete",
        Bucket = string.Empty,
        Device = "phone",
        Count = 1,
    };

    private async Task<HttpResponseMessage> PostAsync(string name, int count, HttpStatusCode expected)
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory);
        var day = _today.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        var response = await client.PostAsJsonAsync(
            "/metrics",
            new { counters = new[] { new { name, device = "phone", day, count } } },
            TestContext.Current.CancellationToken);
        Assert.Equal(expected, response.StatusCode);
        return response;
    }
}
