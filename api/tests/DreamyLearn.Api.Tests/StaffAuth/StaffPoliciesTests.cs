using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.StaffAuth;

namespace DreamyLearn.Api.Tests.StaffAuth;

public sealed class StaffPoliciesTests
{
    [Theory]
    [InlineData(StaffPolicies.StaffOnly)]
    [InlineData(StaffPolicies.StaffAdmin)]
    [InlineData(StaffPolicies.StaffAuthor)]
    [InlineData(StaffPolicies.StaffReviewer)]
    public void AdminPassesEveryStaffPolicy(string policy)
    {
        Assert.True(StaffPolicies.Allows(StaffRole.Admin, policy));
    }

    [Fact]
    public void AuthorPassesOnlyTheAuthorPolicy()
    {
        Assert.True(StaffPolicies.Allows(StaffRole.Author, StaffPolicies.StaffAuthor));
        Assert.True(StaffPolicies.Allows(StaffRole.Author, StaffPolicies.StaffOnly));
        Assert.False(StaffPolicies.Allows(StaffRole.Author, StaffPolicies.StaffAdmin));
        Assert.False(StaffPolicies.Allows(StaffRole.Author, StaffPolicies.StaffReviewer));
    }

    [Fact]
    public void ReviewerPassesOnlyTheReviewerPolicy()
    {
        Assert.True(StaffPolicies.Allows(StaffRole.Reviewer, StaffPolicies.StaffReviewer));
        Assert.True(StaffPolicies.Allows(StaffRole.Reviewer, StaffPolicies.StaffOnly));
        Assert.False(StaffPolicies.Allows(StaffRole.Reviewer, StaffPolicies.StaffAdmin));
        Assert.False(StaffPolicies.Allows(StaffRole.Reviewer, StaffPolicies.StaffAuthor));
    }

    [Theory]
    [InlineData(StaffRole.Admin)]
    [InlineData(StaffRole.Author)]
    [InlineData(StaffRole.Reviewer)]
    public void NoStaffRolePassesTheParentPolicy(StaffRole role)
    {
        Assert.False(StaffPolicies.Allows(role, StaffPolicies.ParentOnly));
    }
}
