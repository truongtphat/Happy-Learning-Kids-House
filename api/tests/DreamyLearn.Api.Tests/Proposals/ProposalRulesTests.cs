using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Proposals;
using DreamyLearn.Api.Features.Proposals.Kinds;

namespace DreamyLearn.Api.Tests.Proposals;

public sealed class ProposalRulesTests
{
    // Reading needs no database.
    private static readonly IProposalKind[] _kinds =
    [
        new SceneProposal(null!), new ColoringPictureProposal(null!), new CrayonsProposal(null!), new LevelProposal(null!, null!), new IdeaProposal(null!),
    ];

    [Fact]
    public void EveryExampleIsFine()
    {
        Assert.All(_kinds, kind =>
        {
            var reading = Read(kind.Name, Example(kind.Name));

            Assert.Empty(reading.Problems);
            Assert.NotEmpty(reading.Title);
            Assert.Contains(kind.Area, AiAreas.All);
            // Reading what was stored gives the same again.
            Assert.Equal(reading.ContentJson, kind.Read(JsonElement.Parse(reading.ContentJson!)).ContentJson);
        });
    }

    [Theory]
    [InlineData("""[]""", "invalid_content", "")]
    [InlineData("""{"title":"A","title":"B","text":"x"}""", "invalid_field", "")]
    [InlineData("""{"title":"A","text":"x","state":"accepted"}""", "invalid_field", "state")]
    [InlineData("""{"title":"A"}""", "invalid_field", "")]
    [InlineData("""{"title":1,"text":"x"}""", "invalid_field", "title")]
    [InlineData("""{"title":null,"text":"x"}""", "invalid_field", "title")]
    [InlineData("""{"title":"\ud800","text":"x"}""", "invalid_field", "title")]
    [InlineData("""{"title":" ","text":"x"}""", "invalid_text", "title")]
    [InlineData("""{"title":"A\u202eB","text":"x"}""", "invalid_text", "title")]
    [InlineData("""{"title":"A","text":"a\u0000b"}""", "invalid_text", "text")]
    public void WhatCannotBeReadIsRefused(string json, string code, string path)
    {
        var problem = Assert.Single(Kind("idea").Read(JsonElement.Parse(json)).Problems);

        Assert.Equal(code, problem.Code);
        Assert.Equal(path, path.Length == 0 ? string.Empty : problem.Path);
        Assert.NotEmpty(problem.Text);
    }

    [Fact]
    public void AnIdeaHasLimitsAndStaysPlainText()
    {
        Assert.Contains("<b>Not code</b>", JsonNode.Parse(Read("idea", ProposalExamples.Idea()).ContentJson!)!["text"]!.GetValue<string>(), StringComparison.Ordinal);
        Refused("idea", idea => idea["title"] = new string('a', 121), "invalid_text", "title");
        Refused("idea", idea => idea["text"] = new string('a', 10_001), "invalid_text", "text");
        Refused("idea", idea => idea["text"] = new string('a', 70_000), "invalid_content", string.Empty);
    }

    [Fact]
    public void NamesThatChildrenSeeAreChecked()
    {
        Refused("coloring-picture", picture => picture["name"]!["vi"] = "", "missing_name", string.Empty);
        Refused("coloring-picture", picture => picture["name"]!["en"] = "www.example.com", "link", "name.en");
        Refused("scene", scene => scene["name"]!["vi"] = "Ao\u200b", "hidden_character", "name.vi");
        Refused("scene", scene => scene["name"]!["en"] = new string('a', 41), "name_too_long", "name");
        Refused("crayons", crayons => crayons["boxes"]![0]!["name"]!["en"] = "<b>Soft</b>", "markup", "boxes.0.name.en");
        Refused("level", level => level["title"]!["en"] = "Call 0901234567", "invalid_title", string.Empty);
    }

    [Fact]
    public void TheRulesOfTheStudioCount()
    {
        Refused("coloring-picture", picture => picture["theme"] = "cars", "invalid_theme", string.Empty);
        Refused("crayons", crayons => crayons["sizes"] = new JsonArray(48, 12), "invalid_sizes", string.Empty);
        Refused("crayons", crayons => crayons["boxes"]![0]!["colors"]![0] = "red", "invalid_color", string.Empty);
        Refused("crayons", crayons => crayons["boxes"] = new JsonArray((JsonNode?)null), "no_visible_box", string.Empty);
        Refused("scene", scene => scene["scene"]!["outfit"]!["head"] = "crown", "invalid_scene", "scene");
        Refused("scene", scene => scene["scene"]!.AsObject().Remove("background"), "missing_picture", "scene.background");
        Refused("scene", scene => scene["scene"]!["background"] = "../secret.webp", "invalid_scene", "scene");
        Refused("level", level => level["contentLanguage"] = "fr", "invalid_language", string.Empty);
    }

    [Fact]
    public void ALevelIsNewOrAnOrder()
    {
        Refused("level", level => level.Remove("title"), "new_or_order", string.Empty);
        Refused("level", level => level["order"] = new JsonArray(), "new_or_order", string.Empty);
    }

    private static void Refused(string kind, Action<JsonObject> change, string code, string path)
    {
        var content = Example(kind);
        change(content);
        Assert.Contains(Read(kind, content).Problems, problem => problem.Code == code && problem.Path == path);
    }

    private static JsonObject Example(string kind) => kind switch
    {
        "scene" => ProposalExamples.Scene("pond.webp"),
        "coloring-picture" => ProposalExamples.ColoringPicture("turtle.webp"),
        "crayons" => ProposalExamples.Crayons(),
        "level" => ProposalExamples.Level("math"),
        "idea" => ProposalExamples.Idea(),
        _ => throw new ArgumentOutOfRangeException(nameof(kind), kind, null),
    };

    private static IProposalKind Kind(string name) => _kinds.Single(kind => kind.Name == name);

    private static ProposalReading Read(string kind, JsonObject content) => Kind(kind).Read(JsonElement.Parse(content.ToJsonString()));
}
