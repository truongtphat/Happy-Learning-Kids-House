using System.Text.Json.Nodes;

namespace DreamyLearn.Api.Tests.Proposals;

/// <summary>One good proposal of each kind, as an AI tool sends it.</summary>
public static class ProposalExamples
{
    public static JsonObject Scene(string background) => Parse($$"""
        {
          "name": {"en": "Quiet pond", "vi": "Ao yên tĩnh"},
          "scene": {
            "schemaVersion": 1,
            "outfit": {"head": "straw-hat", "scarf": "teal", "backpack": "green"},
            "friends": [],
            "cheer": {"kind": "leaves"},
            "background": "{{background}}"
          }
        }
        """);

    public static JsonObject ColoringPicture(string picture) => Parse($$"""
        {"name": {"en": "Turtle", "vi": "Rùa"}, "theme": "sea", "picture": "{{picture}}"}
        """);

    public static JsonObject Crayons() => Parse("""
        {
          "boxes": [{"id": "soft", "name": {"en": "Soft", "vi": "Dịu"}, "colors": ["#d8433b", "#a1b2c3"], "shown": true}],
          "sizes": [12, 48]
        }
        """);

    public static JsonObject Level(string island) => Parse($$"""
        {"island": "{{island}}", "title": {"en": "Up to 100", "vi": "Đến 100"} }
        """);

    public static JsonObject Idea() => Parse("""
        {"title": "A music island", "text": "Children tap rhythms.\nWhy: listening.\n<b>Not code</b>"}
        """);

    private static JsonObject Parse(string json) => JsonNode.Parse(json)!.AsObject();
}
