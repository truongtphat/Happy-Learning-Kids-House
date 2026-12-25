using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons;

namespace DreamyLearn.Api.Tests.Lessons;

public sealed class LessonTransitionsTests
{
    private const LessonVersionStatus Draft = LessonVersionStatus.Draft;
    private const LessonVersionStatus InReview = LessonVersionStatus.InReview;
    private const LessonVersionStatus Published = LessonVersionStatus.Published;
    private const LessonVersionStatus Archived = LessonVersionStatus.Archived;

    [Theory]
    [InlineData(Draft, InReview, StaffRole.Author, true, LessonTransitionDecision.Allowed)]
    [InlineData(Draft, InReview, StaffRole.Author, false, LessonTransitionDecision.InvalidTransition)]
    [InlineData(Draft, InReview, StaffRole.Admin, false, LessonTransitionDecision.Allowed)]
    [InlineData(Draft, InReview, StaffRole.Reviewer, false, LessonTransitionDecision.InvalidTransition)]
    [InlineData(InReview, Draft, StaffRole.Reviewer, false, LessonTransitionDecision.Allowed)]
    [InlineData(InReview, Draft, StaffRole.Admin, true, LessonTransitionDecision.Allowed)]
    [InlineData(InReview, Draft, StaffRole.Author, true, LessonTransitionDecision.InvalidTransition)]
    [InlineData(InReview, Published, StaffRole.Reviewer, false, LessonTransitionDecision.Allowed)]
    [InlineData(InReview, Published, StaffRole.Reviewer, true, LessonTransitionDecision.ReviewerIsAuthor)]
    [InlineData(InReview, Published, StaffRole.Admin, true, LessonTransitionDecision.Allowed)]
    [InlineData(InReview, Published, StaffRole.Author, true, LessonTransitionDecision.InvalidTransition)]
    [InlineData(InReview, Published, StaffRole.Author, false, LessonTransitionDecision.InvalidTransition)]
    [InlineData(Published, Archived, StaffRole.Admin, false, LessonTransitionDecision.Allowed)]
    [InlineData(Published, Archived, StaffRole.Reviewer, false, LessonTransitionDecision.InvalidTransition)]
    [InlineData(Published, Archived, StaffRole.Author, true, LessonTransitionDecision.InvalidTransition)]
    [InlineData(Draft, Published, StaffRole.Admin, true, LessonTransitionDecision.InvalidTransition)]
    [InlineData(Draft, Archived, StaffRole.Admin, true, LessonTransitionDecision.InvalidTransition)]
    [InlineData(Draft, Draft, StaffRole.Admin, true, LessonTransitionDecision.InvalidTransition)]
    [InlineData(InReview, Archived, StaffRole.Admin, false, LessonTransitionDecision.InvalidTransition)]
    [InlineData(Published, Draft, StaffRole.Admin, false, LessonTransitionDecision.InvalidTransition)]
    [InlineData(Archived, Draft, StaffRole.Admin, false, LessonTransitionDecision.InvalidTransition)]
    public void AllowedFollowsTheTransitionRules(
        LessonVersionStatus from,
        LessonVersionStatus to,
        StaffRole role,
        bool isAuthor,
        LessonTransitionDecision expected)
    {
        Assert.Equal(expected, LessonTransitions.Allowed(from, to, role, isAuthor));
    }

    [Theory]
    [InlineData(StaffRole.Reviewer, false, LessonTransitionDecision.AdminNeeded)]
    [InlineData(StaffRole.Author, true, LessonTransitionDecision.InvalidTransition)]
    [InlineData(StaffRole.Contributor, true, LessonTransitionDecision.InvalidTransition)]
    [InlineData(StaffRole.Admin, false, LessonTransitionDecision.Allowed)]
    public void WorkOfAnAiToolIsPublishedByAnAdminOnly(StaffRole role, bool isAuthor, LessonTransitionDecision expected)
    {
        Assert.Equal(expected, LessonTransitions.Allowed(InReview, Published, role, isAuthor, needsAdmin: true));
    }

    [Theory]
    [InlineData(LessonVersionStatus.Draft, "draft")]
    [InlineData(LessonVersionStatus.InReview, "in_review")]
    [InlineData(LessonVersionStatus.Published, "published")]
    [InlineData(LessonVersionStatus.Archived, "archived")]
    public void WireNamesAreSnakeCase(LessonVersionStatus status, string wireName)
    {
        Assert.Equal(wireName, LessonVersionStatusNames.ToWireName(status));
        Assert.True(LessonVersionStatusNames.TryParse(wireName, out var parsed));
        Assert.Equal(status, parsed);
    }

    [Theory]
    [InlineData("InReview")]
    [InlineData("in-review")]
    [InlineData("")]
    [InlineData(null)]
    public void UnknownWireNamesAreRefused(string? wireName)
    {
        Assert.False(LessonVersionStatusNames.TryParse(wireName, out _));
    }
}
