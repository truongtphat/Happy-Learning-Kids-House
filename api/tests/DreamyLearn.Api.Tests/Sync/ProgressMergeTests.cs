using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Sync;

namespace DreamyLearn.Api.Tests.Sync;

public sealed class ProgressMergeTests
{
    private static readonly DateTimeOffset _day1 = new(2026, 12, 1, 0, 0, 0, TimeSpan.Zero);
    private static readonly DateTimeOffset _day2 = _day1.AddDays(1);
    private static readonly DateTimeOffset _day3 = _day1.AddDays(2);

    [Fact]
    public void BestStarsNeverDecreases()
    {
        var existing = new ProgressState(3, _day1, 2);

        var merged = ProgressMerge.Apply(existing, [Completion(1, _day2)]);

        Assert.Equal(3, merged!.BestStars);
    }

    [Fact]
    public void TakesTheMaxStarsOfTheBatch()
    {
        var merged = ProgressMerge.Apply(null, [Completion(1, _day1), Completion(3, _day2), Completion(2, _day3)]);

        Assert.Equal(3, merged!.BestStars);
    }

    [Fact]
    public void CompletedAtKeepsTheEarliest()
    {
        var existing = new ProgressState(1, _day3, 1);

        var merged = ProgressMerge.Apply(existing, [Completion(1, _day2), Completion(1, _day1)]);

        Assert.Equal(_day1, merged!.CompletedAt);
    }

    [Fact]
    public void AttemptsCountsOnlyNewCompletions()
    {
        var existing = new ProgressState(1, _day1, 4);
        var newEvents = new[]
        {
            Completion(1, _day2),
            Completion(2, _day2),
            new MergedEvent(ProgressEventType.Started, null, _day2),
        };

        var merged = ProgressMerge.Apply(existing, newEvents);

        Assert.Equal(6, merged!.Attempts);
    }

    [Fact]
    public void StartedOnlyCreatesNoProgress()
    {
        var merged = ProgressMerge.Apply(null, [new MergedEvent(ProgressEventType.Started, null, _day1)]);

        Assert.Null(merged);
    }

    [Fact]
    public void ZeroStarCompletionStillCompletes()
    {
        var merged = ProgressMerge.Apply(null, [Completion(0, _day1)]);

        Assert.Equal(_day1, merged!.CompletedAt);
        Assert.Equal(0, merged.BestStars);
    }

    private static MergedEvent Completion(int stars, DateTimeOffset occurredAt) =>
        new(ProgressEventType.Completed, stars, occurredAt);
}
