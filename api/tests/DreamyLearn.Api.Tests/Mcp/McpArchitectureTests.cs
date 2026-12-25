using System.Reflection;
using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Mcp;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.Languages;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Tests.Mcp;

public sealed partial class McpArchitectureTests
{
    private static readonly string[] _family =
        ["Parent", "Child", "Children", "Progress", "AccessPass", "AccessPasses", "DeviceLink", "LearningPath", "Reward", "PlayDay", "Practice"];

    [Fact]
    [Trait(Attack.Number, "F1")]
    public void TheCodeForAiToolsDoesNotKnowFamilies()
    {
        var folder = Path.Combine(RepositoryFolder.Root(), "api", "src", "DreamyLearn.Api", "Features", "Mcp");
        // The login names what it closes, in a comment.
        var files = Directory.GetFiles(folder, "*.cs", SearchOption.AllDirectories).Where(file => Path.GetFileName(file) != "McpLoginCommand.cs").ToList();

        Assert.NotEmpty(files);
        Assert.All(files, file =>
        {
            var words = Word().Matches(CommentOrText().Replace(File.ReadAllText(file), string.Empty)).Select(match => match.Value).ToList();
            Assert.DoesNotContain(words, word => _family.Any(name => word.StartsWith(name, StringComparison.Ordinal)));
        });
    }

    [Fact]
    [Trait(Attack.Number, "C5")]
    public void EveryToolSaysWhoMayUseIt()
    {
        var tools = typeof(McpSetup).Assembly.GetTypes()
            .SelectMany(type => type.GetMethods())
            .Where(method => method.GetCustomAttribute<McpServerToolAttribute>() is not null)
            .ToList();

        Assert.NotEmpty(tools);
        Assert.All(tools, method => Assert.True(
            method.GetCustomAttribute<ForAreaAttribute>() is { Areas.Count: > 0 } != (method.GetCustomAttribute<ForEveryAreaAttribute>() is not null),
            $"{method.Name} needs exactly one of ForArea and ForEveryArea."));
    }

    [GeneratedRegex(@"\b[A-Z]\w+")]
    private static partial Regex Word();

    [GeneratedRegex(@"//.*|""[^""\n]*""")]
    private static partial Regex CommentOrText();
}
