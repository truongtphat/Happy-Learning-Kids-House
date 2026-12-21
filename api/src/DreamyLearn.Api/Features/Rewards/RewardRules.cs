namespace DreamyLearn.Api.Features.Rewards;

public static class RewardRules
{
    public static IReadOnlyList<string> Earned(int completedLessons, int maxBestStars)
    {
        var earned = new List<string>();
        if (completedLessons >= 1)
        {
            earned.Add("first-lesson");
        }

        if (completedLessons >= 5)
        {
            earned.Add("five-lessons");
        }

        if (completedLessons >= 10)
        {
            earned.Add("ten-lessons");
        }

        if (maxBestStars >= 3)
        {
            earned.Add("three-stars");
        }

        return earned;
    }
}
