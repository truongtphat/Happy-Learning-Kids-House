using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Sync;

public sealed record ProgressState(int BestStars, DateTimeOffset? CompletedAt, int Attempts);

public sealed record MergedEvent(ProgressEventType Type, int? Stars, DateTimeOffset OccurredAt);

public static class ProgressMerge
{
    public static ProgressState? Apply(ProgressState? existing, IReadOnlyList<MergedEvent> newEvents)
    {
        var completions = newEvents.Where(stored => stored.Type == ProgressEventType.Completed).ToList();
        if (completions.Count == 0)
        {
            return existing;
        }

        var bestStars = Math.Max(
            existing?.BestStars ?? 0,
            completions.Max(completion => completion.Stars ?? 0));

        var completionTimes = completions
            .Select(completion => (DateTimeOffset?)completion.OccurredAt)
            .Append(existing?.CompletedAt);
        var completedAt = completionTimes.Min();

        var attempts = (existing?.Attempts ?? 0) + completions.Count;

        return new ProgressState(bestStars, completedAt, attempts);
    }
}
