using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Lessons;

public enum LessonTransitionDecision
{
    Allowed,
    InvalidTransition,
    ReviewerIsAuthor,
    AdminNeeded,
}

public static class LessonTransitions
{
    public static LessonTransitionDecision Allowed(
        LessonVersionStatus from,
        LessonVersionStatus to,
        StaffRole role,
        bool isAuthor,
        bool needsAdmin = false) => (from, to) switch
        {
            (LessonVersionStatus.Draft, LessonVersionStatus.InReview) => Permit(isAuthor || role == StaffRole.Admin),
            (LessonVersionStatus.InReview, LessonVersionStatus.Draft) => Permit(IsReviewer(role)),
            (LessonVersionStatus.InReview, LessonVersionStatus.Published) => Publish(role, isAuthor, needsAdmin),
            (LessonVersionStatus.Published, LessonVersionStatus.Archived) => Permit(role == StaffRole.Admin),
            _ => LessonTransitionDecision.InvalidTransition,
        };

    private static LessonTransitionDecision Permit(bool condition) =>
        condition ? LessonTransitionDecision.Allowed : LessonTransitionDecision.InvalidTransition;

    private static LessonTransitionDecision Publish(StaffRole role, bool isAuthor, bool needsAdmin)
    {
        if (role == StaffRole.Admin)
        {
            return LessonTransitionDecision.Allowed;
        }

        if (role != StaffRole.Reviewer)
        {
            return LessonTransitionDecision.InvalidTransition;
        }

        if (needsAdmin)
        {
            return LessonTransitionDecision.AdminNeeded;
        }

        return isAuthor ? LessonTransitionDecision.ReviewerIsAuthor : LessonTransitionDecision.Allowed;
    }

    private static bool IsReviewer(StaffRole role) => role is StaffRole.Reviewer or StaffRole.Admin;
}

public static class LessonVersionStatusNames
{
    public static string ToWireName(LessonVersionStatus status) => status switch
    {
        LessonVersionStatus.Draft => "draft",
        LessonVersionStatus.InReview => "in_review",
        LessonVersionStatus.Published => "published",
        LessonVersionStatus.Archived => "archived",
        _ => throw new ArgumentOutOfRangeException(nameof(status), status, null),
    };

    public static bool TryParse(string? wireName, out LessonVersionStatus status)
    {
        foreach (var candidate in Enum.GetValues<LessonVersionStatus>())
        {
            if (ToWireName(candidate) == wireName)
            {
                status = candidate;
                return true;
            }
        }

        status = default;
        return false;
    }
}
