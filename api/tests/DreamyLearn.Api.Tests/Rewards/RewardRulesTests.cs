using DreamyLearn.Api.Features.Rewards;

namespace DreamyLearn.Api.Tests.Rewards;

// The kids app has the same rules and cases (reward-rules.test.ts): change both together.
public sealed class RewardRulesTests
{
    [Fact]
    public void NothingBeforeFirstLesson()
    {
        Assert.Empty(RewardRules.Earned(0, 0));
    }

    [Fact]
    public void FirstLessonAtOne()
    {
        Assert.Equal(["first-lesson"], RewardRules.Earned(1, 1));
    }

    [Fact]
    public void FiveAndTenAreCumulative()
    {
        var earned = RewardRules.Earned(10, 2);

        Assert.Contains("first-lesson", earned);
        Assert.Contains("five-lessons", earned);
        Assert.Contains("ten-lessons", earned);
        Assert.DoesNotContain("three-stars", earned);
    }

    [Fact]
    public void ThreeStarsNeedsThreeBestStars()
    {
        Assert.Contains("three-stars", RewardRules.Earned(1, 3));
        Assert.DoesNotContain("three-stars", RewardRules.Earned(1, 2));
    }
}
