using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Metrics;

public static class MetricsEndpoints
{
    public static IEndpointRouteBuilder MapMetricsEndpoints(this IEndpointRouteBuilder endpoints)
    {
        // Anonymous on purpose: nothing in the request may link a count to an account.
        endpoints.MapPost("/metrics", AddMetrics)
            .WithName("AddMetrics")
            .WithTags("Metrics")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .AllowAnonymous()
            .RequireRateLimiting(RateLimiting.MetricsPolicy);

        return endpoints;
    }

    private static async Task<IResult> AddMetrics(
        MetricsRequest request,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        if (MetricRules.Parse(request, now) is not { } counters)
        {
            return TypedResults.Problem(
                title: "Invalid metrics.",
                statusCode: StatusCodes.Status400BadRequest,
                extensions: new Dictionary<string, object?> { ["errors"] = new[] { MetricRules.InvalidMetrics } });
        }

        await StoreAsync(db, counters, cancellationToken);

        var oldestKeptDay = MetricRules.OldestKeptDay(now);
        await db.MetricCounters.Where(counter => counter.Day < oldestKeptDay).ExecuteDeleteAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    private static async Task StoreAsync(
        DreamyLearnDbContext db,
        IReadOnlyList<MetricCounter> counters,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        foreach (var counter in counters)
        {
            // Added in the database, so concurrent requests never lose a count.
            await db.Database.ExecuteSqlAsync(
                $"""
                INSERT INTO metric_counter (day, name, bucket, device, count)
                VALUES ({counter.Day}, {counter.Name}, {counter.Bucket}, {counter.Device}, {counter.Count})
                ON CONFLICT (day, name, bucket, device)
                DO UPDATE SET count = metric_counter.count + EXCLUDED.count
                """,
                cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
    }
}
