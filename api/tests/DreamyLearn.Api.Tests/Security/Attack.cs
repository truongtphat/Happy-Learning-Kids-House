using System.Net;
using System.Security.Cryptography;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Tests.Integration;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Security;

// Shared tools for tests that try to cheat. Mark each test with [Trait(Attack.Number, "A3")]: check_attack_tests.py looks for it.
public static class Attack
{
    public const string Number = "Attack";
    public const int CallsAtOnce = 50;

    private const string ForwardedForHeader = "X-Forwarded-For";

    public static async Task<IReadOnlyList<HttpStatusCode>> AtOnceAsync(Func<Task<HttpResponseMessage>> call, int calls = CallsAtOnce)
    {
        var start = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var running = Enumerable.Range(0, calls).Select(async _ =>
        {
            await start.Task;
            using var response = await call();
            return response.StatusCode;
        }).ToList();
        start.SetResult();

        return await Task.WhenAll(running);
    }

    public static string RandomAddress() =>
        $"10.{Random.Shared.Next(256)}.{Random.Shared.Next(256)}.{Random.Shared.Next(1, 255)}";

    public static void FromAnotherAddress(HttpRequestMessage request) =>
        request.Headers.Add(ForwardedForHeader, RandomAddress());

    // One fingerprint per published file and per table: two equal snapshots mean the attack changed nothing.
    public static async Task<IReadOnlyDictionary<string, string>> SnapshotAsync(WebApplicationFactory<Program> factory, string mediaRoot)
    {
        var snapshot = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var file in Directory.EnumerateFiles(mediaRoot, "*", SearchOption.AllDirectories))
        {
            var bytes = await File.ReadAllBytesAsync(file, TestContext.Current.CancellationToken);
            snapshot[$"file {Path.GetRelativePath(mediaRoot, file)}"] = Convert.ToHexString(SHA256.HashData(bytes));
        }

        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            foreach (var table in db.Model.GetEntityTypes().Select(entity => entity.GetTableName()!).Distinct())
            {
                snapshot[$"table {table}"] = await TableFingerprintAsync(db, table);
            }

            return true;
        });

        return snapshot;
    }

    // The table name comes from our own model, never from input.
    private static Task<string> TableFingerprintAsync(DreamyLearnDbContext db, string table)
    {
        var sql = "SELECT md5(coalesce(string_agg(entry::text, '|' ORDER BY entry::text), '')) AS \"Value\" FROM \"" + table + "\" AS entry";
        return db.Database.SqlQueryRaw<string>(sql).SingleAsync(TestContext.Current.CancellationToken);
    }
}
