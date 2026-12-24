using System.Text.Json;
using DreamyLearn.Api.Features.Catalog;

namespace DreamyLearn.Api.Features.Languages;

public static class LocalizedTextJson
{
    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);

    /// <param name="json">The stored <c>{ en, vi }</c>.</param>
    /// <param name="owner">Names the record in the error, for example "lesson 0193…".</param>
    public static LocalizedTextResponse Parse(string json, string owner)
    {
        try
        {
            return JsonSerializer.Deserialize<LocalizedTextResponse>(json, _jsonOptions)
                ?? throw new InvalidOperationException($"A title or name of {owner} is empty.");
        }
        catch (JsonException exception)
        {
            throw new InvalidOperationException($"A title or name of {owner} is not valid JSON.", exception);
        }
    }
}
