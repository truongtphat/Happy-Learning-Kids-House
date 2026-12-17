using System.Security.Claims;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;

namespace DreamyLearn.Api.Tests.StaffAuth;

public sealed class ClaimsTests
{
    private static readonly Guid _staffId = Guid.NewGuid();

    [Fact]
    public void GetParentIdThrowsOnAStaffPrincipal()
    {
        var principal = StaffPrincipal("admin");

        Assert.Throws<UnauthorizedAccessException>(() => principal.GetParentId());
    }

    [Fact]
    public void GetStaffIdReadsTheSubOfAStaffPrincipal()
    {
        var principal = StaffPrincipal("author");

        Assert.Equal(_staffId, principal.GetStaffId());
    }

    [Theory]
    [InlineData("admin", StaffRole.Admin)]
    [InlineData("author", StaffRole.Author)]
    [InlineData("reviewer", StaffRole.Reviewer)]
    public void GetStaffRoleParsesEachRole(string claimValue, StaffRole expected)
    {
        var principal = StaffPrincipal(claimValue);

        Assert.Equal(expected, principal.GetStaffRole());
    }

    [Fact]
    public void GetStaffRoleThrowsForAnUnknownRole()
    {
        var principal = StaffPrincipal("superuser");

        Assert.Throws<UnauthorizedAccessException>(() => principal.GetStaffRole());
    }

    [Fact]
    public void GetStaffRoleThrowsWhenTheClaimIsMissing()
    {
        var principal = new ClaimsPrincipal(new ClaimsIdentity([
            new Claim("sub", _staffId.ToString()),
            new Claim("account", "staff"),
        ]));

        Assert.Throws<UnauthorizedAccessException>(() => principal.GetStaffRole());
    }

    private static ClaimsPrincipal StaffPrincipal(string role) => new(new ClaimsIdentity([
        new Claim("sub", _staffId.ToString()),
        new Claim("account", "staff"),
        new Claim(ClaimTypes.Role, role),
    ]));
}
