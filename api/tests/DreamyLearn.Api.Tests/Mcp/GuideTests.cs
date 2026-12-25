using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Mcp.Guides;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Tests.Languages;
using DreamyLearn.Api.Tests.Lessons.Checks;

namespace DreamyLearn.Api.Tests.Mcp;

public sealed partial class GuideTests
{
    private const int MaxWords = 1_500;

    private static readonly string[] _names = ["art", "curriculum", "ideas", "lessons", "scenes", "start", "vietnamese"];

    [Fact]
    public void EveryGuideIsFoundAndShort()
    {
        Assert.Equal(_names, GuideLibrary.All.Select(guide => guide.Name));
        Assert.All(GuideLibrary.All, guide =>
        {
            Assert.InRange(guide.Text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Length, 200, MaxWords);
            Assert.InRange(guide.About.Length, 10, 80);
        });
    }

    [Fact]
    public void EveryFactIsFilledInAndUsed()
    {
        var folder = Path.Combine(RepositoryFolder.Root(), "api", "src", "DreamyLearn.Api", "Features", "Mcp", "Guides");
        var used = Directory.GetFiles(folder, "*.md")
            .SelectMany(file => Fact().Matches(File.ReadAllText(file)))
            .Select(match => match.Groups[1].Value)
            .ToHashSet(StringComparer.Ordinal);

        Assert.Equal(GuideFacts.All.Keys.Order(StringComparer.Ordinal), used.Order(StringComparer.Ordinal));
        Assert.All(GuideLibrary.All, guide => Assert.DoesNotContain("{{", guide.Text, StringComparison.Ordinal));
    }

    [Fact]
    public void ExamplesOfLessonsPassTheChecksAndShowEveryType()
    {
        var examples = ExamplesIn("lessons");
        var lesson = examples[0];
        var place = new LessonPlace("example", "math", 1, null);

        AssertPasses(LessonPlacement.WithPlace(JsonSerializer.SerializeToElement(lesson), place));
        Assert.All(examples.Skip(1), activity => AssertPasses(JsonSerializer.SerializeToElement(LessonExamples.Lesson(activity))));
        var types = examples.Skip(1).Concat(lesson["activities"]!.AsArray()).Select(activity => (string)activity!["type"]!).Distinct();
        Assert.Equal(LessonFormat.Types.Order(StringComparer.Ordinal), types.Order(StringComparer.Ordinal));
    }

    [Fact]
    public void TheExampleOfASceneCanBeSaved() =>
        Assert.NotNull(SceneContentRules.Read(JsonSerializer.SerializeToElement(Assert.Single(ExamplesIn("scenes")))));

    [Fact]
    public void GuidesNameOnlyToolsThatExist()
    {
        var tools = McpToolNames.All();
        var named = GuideLibrary.All
            .SelectMany(guide => ToolName().Matches(guide.Text))
            .Select(match => match.Value.Trim('`'))
            .Where(name => !name.StartsWith("changed_", StringComparison.Ordinal));

        Assert.All(named, name => Assert.Contains(name, tools));
    }

    [Fact]
    public void GuidesHaveNoAddresses() =>
        Assert.All(GuideLibrary.All, guide => Assert.DoesNotMatch(@"https?:|www\.|@|docs/|(?<!-)\bM\d+\b", guide.Text));

    private static void AssertPasses(JsonElement lesson)
    {
        var (problems, notes) = LessonContentRules.CheckForReview(lesson);
        Assert.Empty(problems.Concat(notes));
    }

    private static List<JsonNode> ExamplesIn(string guide) =>
        Example().Matches(GuideLibrary.Find(guide)!.Text).Select(match => JsonNode.Parse(match.Groups[1].Value)!).ToList();

    [GeneratedRegex(@"```json\r?\n(.*?)```", RegexOptions.Singleline)]
    private static partial Regex Example();

    [GeneratedRegex(@"\{\{([^}]+)\}\}")]
    private static partial Regex Fact();

    [GeneratedRegex("`[a-z]+(_[a-z]+)+`")]
    private static partial Regex ToolName();
}
