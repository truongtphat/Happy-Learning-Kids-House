using DreamyLearn.Api.Features.AiSignIn;

namespace DreamyLearn.Api.Tests.AiSignIn;

public sealed class KnownAiToolsTests
{
    [Fact]
    public void ToolsOnAComputerComeBackOnlyToThatComputer()
    {
        var waysBack = KnownAiTools.All.Where(tool => tool.IsNative).SelectMany(tool => tool.WaysBack);

        Assert.All(waysBack, uri => Assert.True(uri is { IsLoopback: true, AbsolutePath: "/callback", IsDefaultPort: true }));
    }

    [Fact]
    public void OtherToolsComeBackOverHttps()
    {
        var waysBack = KnownAiTools.All.Where(tool => !tool.IsNative).SelectMany(tool => tool.WaysBack);

        Assert.All(waysBack, uri => Assert.True(uri.Scheme == Uri.UriSchemeHttps && !uri.IsLoopback));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("claude code")]
    [InlineData("https://claude.ai/oauth/claude-code-client-metadata/")]
    [InlineData("HTTPS://CLAUDE.AI/oauth/claude-code-client-metadata")]
    public void AnIdMustMatchExactly(string? id) => Assert.Null(KnownAiTools.Find(id));
}
