using System.Text.Json;

namespace DreamyLearn.Api.Features.Lessons;

public sealed record SpokenField(string Slot, string Field);

/// <summary>The question formats, from <c>packages/lesson-schema</c>; its build writes the list.</summary>
public static class ActivityTypes
{
    private const string ListFile = "activity-types.json";

    private static readonly Dictionary<string, IReadOnlyList<SpokenField>> _spokenByType = Read();

    public static IReadOnlyCollection<string> All => _spokenByType.Keys;

    public static bool Contains(string? type) => type is not null && _spokenByType.ContainsKey(type);

    /// <summary>The fields a voice reads out; none for an unknown type.</summary>
    public static IReadOnlyList<SpokenField> SpokenFields(string? type) =>
        type is null ? [] : _spokenByType.GetValueOrDefault(type, []);

    private static Dictionary<string, IReadOnlyList<SpokenField>> Read()
    {
        using var stream = typeof(ActivityTypes).Assembly.GetManifestResourceStream(ListFile)
            ?? throw new InvalidOperationException($"{ListFile} is not embedded.");
        var entries = JsonSerializer.Deserialize<List<Entry>>(stream, JsonSerializerOptions.Web)
            ?? throw new InvalidOperationException($"{ListFile} is empty.");
        return entries.ToDictionary(entry => entry.Type, entry => entry.Spoken, StringComparer.Ordinal);
    }

    private sealed record Entry(string Type, IReadOnlyList<SpokenField> Spoken);
}
