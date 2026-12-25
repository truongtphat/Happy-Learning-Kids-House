using System.Diagnostics;
using System.Globalization;

namespace DreamyLearn.Api.Tests.Security;

/// <summary>
/// Repeats a test with random data. Short and always the same on every change; for the gate, RANDOM_MINUTES makes it long
/// and RANDOM_SEED different. A failure names the seed and the round, so that it can be repeated.
/// </summary>
internal static class RandomRun
{
    private const int UsualSeed = 16;

    public static async Task RepeatAsync(int rounds, Func<Random, int, Task> tryOnce)
    {
        var minutes = Read("RANDOM_MINUTES") ?? 0;
        var seed = Read("RANDOM_SEED") ?? UsualSeed;
        var random = new Random(seed);
        var clock = Stopwatch.StartNew();
        var round = 0;
        for (; round < rounds || clock.Elapsed < TimeSpan.FromMinutes(minutes); round++)
        {
            try
            {
                await tryOnce(random, round);
            }
            catch (Exception exception)
            {
                throw new InvalidOperationException($"Seed {seed}, round {round}: {exception.Message}", exception);
            }
        }

        TestContext.Current.TestOutputHelper?.WriteLine($"{round} rounds with seed {seed}");
    }

    public static Task RepeatAsync(int rounds, Action<Random, int> tryOnce) => RepeatAsync(rounds, (random, round) =>
    {
        tryOnce(random, round);
        return Task.CompletedTask;
    });

    private static int? Read(string name) =>
        int.TryParse(Environment.GetEnvironmentVariable(name), NumberStyles.None, CultureInfo.InvariantCulture, out var value) ? value : null;
}
