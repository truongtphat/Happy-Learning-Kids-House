using System.Security.Claims;
using DreamyLearn.Api.Features.Auth;

namespace DreamyLearn.Api.Tests.Children;

public sealed class ClaimsPrincipalExtensionsTests
{
    [Fact]
    public void ReadsTheParentIdFromSub()
    {
        var parentId = Guid.NewGuid();
        var principal = new ClaimsPrincipal(new ClaimsIdentity([new Claim("sub", parentId.ToString()), new Claim("account", "parent")]));

        Assert.Equal(parentId, principal.GetParentId());
    }

    [Fact]
    public void ThrowsWhenTheClaimIsMissing()
    {
        var principal = new ClaimsPrincipal(new ClaimsIdentity());

        Assert.Throws<UnauthorizedAccessException>(() => principal.GetParentId());
    }
}
