using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.StaffAuth;

namespace DreamyLearn.Api.Tests.AiAccess;

public sealed class AiAccessCheckTests
{
    private static readonly string[] _areas = [AiAreas.Scenes];

    [Theory]
    [InlineData(StaffRole.Contributor, null, false)]
    [InlineData(StaffRole.Contributor, AccessState.Waiting, false)]
    [InlineData(StaffRole.Contributor, AccessState.Declined, false)]
    [InlineData(StaffRole.Contributor, AccessState.Paused, false)]
    [InlineData(StaffRole.Contributor, AccessState.Approved, true)]
    [InlineData(StaffRole.Guest, null, false)]
    [InlineData(StaffRole.Guest, AccessState.Paused, false)]
    [InlineData(StaffRole.Guest, AccessState.Approved, true)]
    [InlineData(StaffRole.Author, null, true)]
    [InlineData(StaffRole.Author, AccessState.Paused, false)]
    [InlineData(StaffRole.Reviewer, null, true)]
    [InlineData((StaffRole)99, AccessState.Approved, false)]
    public void OnlyAllowedPeopleGetTheirAreas(StaffRole role, AccessState? state, bool hasAccess) =>
        Assert.Equal(hasAccess ? _areas : [], AiAccessCheck.AreasOf(role, state, _areas));

    [Fact]
    public void TheAdminHasEveryArea() =>
        Assert.Equal(AiAreas.All, AiAccessCheck.AreasOf(StaffRole.Admin, null, []));

    [Theory]
    [InlineData(StaffRole.Contributor)]
    [InlineData(StaffRole.Guest)]
    public void NewRolesGetNoneOfTheExistingRights(StaffRole role)
    {
        foreach (var policy in new[] { StaffPolicies.StaffOnly, StaffPolicies.StaffAdmin, StaffPolicies.StaffAuthor, StaffPolicies.StaffReviewer })
        {
            Assert.False(StaffPolicies.Allows(role, policy, AccessState.Approved), policy);
        }
    }

    [Theory]
    [InlineData(StaffRole.Contributor, AccessState.Approved, true, true)]
    [InlineData(StaffRole.Contributor, AccessState.Waiting, true, false)]
    [InlineData(StaffRole.Contributor, AccessState.Declined, true, false)]
    [InlineData(StaffRole.Contributor, AccessState.Paused, true, false)]
    [InlineData(StaffRole.Contributor, null, true, false)]
    [InlineData(StaffRole.Guest, AccessState.Approved, false, false)]
    public void AContributorWorksOnlyWhenApprovedAndAGuestNeverEnters(StaffRole role, AccessState? state, bool canSignIn, bool canWork)
    {
        Assert.Equal(canSignIn, StaffPolicies.Allows(role, StaffPolicies.StudioAccount, state));
        Assert.Equal(canWork, StaffPolicies.Allows(role, StaffPolicies.Contributor, state));
    }

    [Fact]
    public void AreasAreKnownOrderedAndNotRepeated()
    {
        Assert.Equal([AiAreas.Lessons, AiAreas.Scenes], AiAreas.Read(["scenes", "lessons", "scenes"])!);
        Assert.Null(AiAreas.Read(["lessons", "admin"]));
        Assert.Null(AiAreas.Read([]));
        Assert.Null(AiAreas.Read(null));
    }

    [Fact]
    public void TheCheckWordForgivesCaseAndSpacesOnly()
    {
        Assert.Matches(@"\A[a-z]+ [a-z]+\z", CheckWord.Create());
        Assert.True(CheckWord.Matches("apple bridge", "  Apple   BRIDGE "));
        Assert.False(CheckWord.Matches("apple bridge", "bridge apple"));
        Assert.False(CheckWord.Matches("apple bridge", "applebridge"));
        Assert.False(CheckWord.Matches("apple bridge", null));
    }
}
