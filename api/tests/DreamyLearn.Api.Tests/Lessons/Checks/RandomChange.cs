using System.Text.Json.Nodes;

namespace DreamyLearn.Api.Tests.Lessons.Checks;

/// <summary>Changes one random place of a JSON document.</summary>
internal static class RandomChange
{
    private static readonly string[] _values =
    [
        "null", "true", "0", "-1", "3", "1.5", "1e400", "\"\"", "\" \"", "\"…\"", "\"a\"", "\"{b1}\"", "\"{{}\"", "\"\\u202e\"", "\"5 : 0 = 1\"",
        "\"99999 × 99999 × 99999 × 99999 = 1\"", "\"+1-2-3-4-5-6-7-8-9\"", "[]", "{}", "[null]", "{\"en\":null}", "{\"en\":\"a\",\"vi\":\"b\"}", "{\"en\":[\"a\"]}",
    ];

    public static void Apply(JsonNode root, Random random)
    {
        var places = new List<(JsonNode Parent, object Key)>();
        Collect(root, places);
        if (places.Count == 0)
        {
            return;
        }

        var (parent, key) = places[random.Next(places.Count)];
        var value = JsonNode.Parse(_values[random.Next(_values.Length)]);
        switch (parent, key, random.Next(4))
        {
            case (JsonObject fields, string name, 0):
                fields.Remove(name);
                break;
            case (JsonArray entries, int index, 0):
                entries.RemoveAt(index);
                break;
            case (JsonArray entries, int index, 1):
                entries.Add(entries[index]?.DeepClone());
                break;
            case (JsonObject fields, _, 1):
                fields[$"extra{random.Next(9)}"] = value;
                break;
            case (JsonObject fields, string name, _):
                fields[name] = value;
                break;
            case (JsonArray entries, int index, _):
                entries[index] = value;
                break;
        }
    }

    private static void Collect(JsonNode? node, List<(JsonNode Parent, object Key)> places)
    {
        switch (node)
        {
            case JsonObject fields:
                foreach (var (name, child) in fields)
                {
                    places.Add((fields, name));
                    Collect(child, places);
                }

                break;
            case JsonArray entries:
                for (var index = 0; index < entries.Count; index++)
                {
                    places.Add((entries, index));
                    Collect(entries[index], places);
                }

                break;
        }
    }
}
