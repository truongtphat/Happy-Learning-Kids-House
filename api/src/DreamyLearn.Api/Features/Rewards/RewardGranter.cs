using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Rewards;

public static class RewardGranter
{
    public static async Task GrantAsync(
        DreamyLearnDbContext db,
        Guid childId,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var progress = await db.LessonProgresses
            .AsNoTracking()
            .Where(row => row.ChildId == childId)
            .Select(row => new { Completed = row.CompletedAt != null, row.BestStars })
            .ToListAsync(cancellationToken);

        var completedLessons = progress.Count(row => row.Completed);
        var maxBestStars = progress.Select(row => row.BestStars).DefaultIfEmpty(0).Max();
        var earnedSlugs = RewardRules.Earned(completedLessons, maxBestStars).ToArray();
        if (earnedSlugs.Length == 0)
        {
            return;
        }

        var rewardIdsBySlug = await db.Rewards
            .AsNoTracking()
            .Where(reward => earnedSlugs.Contains(reward.Slug))
            .Select(reward => new { reward.Slug, reward.Id })
            .ToListAsync(cancellationToken);

        var alreadyEarnedIds = (await db.ChildRewards
            .AsNoTracking()
            .Where(earned => earned.ChildId == childId)
            .Select(earned => earned.RewardId)
            .ToListAsync(cancellationToken))
            .ToHashSet();

        foreach (var reward in rewardIdsBySlug.Where(reward => !alreadyEarnedIds.Contains(reward.Id)))
        {
            db.ChildRewards.Add(new ChildReward
            {
                ChildId = childId,
                RewardId = reward.Id,
                EarnedAt = now,
            });
        }
    }
}
