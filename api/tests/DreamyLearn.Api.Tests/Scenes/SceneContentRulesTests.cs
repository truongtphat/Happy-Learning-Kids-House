using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Tests.Languages;

namespace DreamyLearn.Api.Tests.Scenes;

public sealed class SceneContentRulesTests
{
    private static readonly string _examples =
        Path.Combine(RepositoryFolder.Root(), "packages", "lesson-schema", "src", "testing", "scenes");

    private static readonly LocalizedTextResponse _forest = new("Forest", "Khu rừng");

    public static TheoryData<string> Examples() => new(Directory.GetFiles(_examples).Select(path => Path.GetFileName(path)));

    // The apps read the same files in scene-examples.test.ts.
    [Theory]
    [MemberData(nameof(Examples))]
    public void BothSidesAgreeOnEveryExample(string file)
    {
        var scene = SceneContentRules.Read(Example(file));

        Assert.Equal(!file.StartsWith("refused-", StringComparison.Ordinal), scene is not null);
        if (scene is not null)
        {
            var canBePublished = SceneContentRules.CheckBeforePublishing(scene, _forest).Count == 0;
            Assert.Equal(file.StartsWith("publish-", StringComparison.Ordinal), canBePublished);
        }
    }

    [Fact]
    public void WhatIsReadIsWrittenBackTheSame()
    {
        var example = Example("publish-full.json");

        var written = SceneJson.Write(SceneContentRules.Read(example));

        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(example.GetRawText()), JsonNode.Parse(written)), written);
    }

    [Fact]
    public void UnknownFieldsAreDropped() =>
        Assert.DoesNotContain("note", SceneJson.Write(SceneContentRules.Read(Example("publish-unknown-field-is-dropped.json"))), StringComparison.Ordinal);

    [Theory]
    [InlineData("null")]
    [InlineData("[]")]
    [InlineData("\"scene\"")]
    public void OnlyAnObjectIsAScene(string json) => Assert.Null(SceneContentRules.Read(JsonElement.Parse(json)));

    [Fact]
    public void MissingAndVeryLongContentIsRefused()
    {
        var tooLong = JsonNode.Parse(Example("publish-full.json").GetRawText())!;
        tooLong["note"] = new string('x', SceneContentRules.MaxContentBytes);

        Assert.Null(SceneContentRules.Read(default));
        Assert.Null(SceneContentRules.Read(JsonSerializer.SerializeToElement(tooLong)));
    }

    [Fact]
    public void ABlankSceneCanBeSavedButNotPublished()
    {
        var blank = SceneContentRules.Read(JsonElement.Parse(SceneJson.Write(SceneContentRules.Blank)));

        Assert.NotNull(blank);
        Assert.Equal([SceneContentRules.MissingPicture], SceneContentRules.CheckBeforePublishing(blank, _forest));
        Assert.Equal(
            [SceneContentRules.MissingName, SceneContentRules.MissingPicture],
            SceneContentRules.CheckBeforePublishing(blank, new LocalizedTextResponse("Forest", "")));
    }

    [Fact]
    public void NamesAreNeededAtTheStartAndMayWaitInADraft()
    {
        var unfinished = new LocalizedTextResponse("Forest", "");
        var tooLong = new LocalizedTextResponse(new string('x', 41), "Rừng");

        Assert.Null(SceneContentRules.CheckNewName(_forest));
        Assert.Equal(SceneContentRules.MissingName, SceneContentRules.CheckNewName(unfinished));
        Assert.Null(SceneContentRules.CheckDraftName(unfinished));
        Assert.Equal(SceneContentRules.NameTooLong, SceneContentRules.CheckNewName(tooLong));
        Assert.Equal(SceneContentRules.NameTooLong, SceneContentRules.CheckDraftName(tooLong));
    }

    [Fact]
    public void EachPictureIsListedOnce() => Assert.Equal(
        ["background.webp", "bird.webp", "fish.webp"],
        SceneContentRules.Pictures(SceneContentRules.Read(Example("publish-full.json"))!));

    private static JsonElement Example(string file) => JsonElement.Parse(File.ReadAllText(Path.Combine(_examples, file)));
}
