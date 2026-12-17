using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Tts;

public sealed record TtsJob(string ActivityId, string Slot, string Locale, Guid VoiceId, string Text, string Key);

// Reads only the spoken fields of lesson content, so no other data can reach a speech provider.
public static class TtsPlanner
{
    public const string PromptSlot = "prompt";
    public const string TargetSlot = "target";

    private const string ListenAndPickType = "listen-and-pick";
    private const int TextHashLength = 8;
    private static readonly string[] _locales = ["en", "vi"];

    public static IReadOnlyList<TtsJob> Plan(Guid versionId, string contentJson, IReadOnlyList<Voice> voices)
    {
        using var document = JsonDocument.Parse(contentJson);
        if (!document.RootElement.TryGetProperty("activities", out var activities) || activities.ValueKind != JsonValueKind.Array)
        {
            return [];
        }

        var jobs = new List<TtsJob>();
        foreach (var activity in activities.EnumerateArray())
        {
            var activityId = StringProperty(activity, "id");
            if (activityId is null)
            {
                continue;
            }

            foreach (var (slot, propertyName) in SpokenFields(activity))
            {
                foreach (var locale in _locales)
                {
                    var text = LocalizedText(activity, propertyName, locale);
                    if (text is null)
                    {
                        continue;
                    }

                    foreach (var voice in voices.Where(candidate => candidate.Active && candidate.Kind == VoiceKind.Tts && candidate.Locale == locale))
                    {
                        jobs.Add(new TtsJob(activityId, slot, locale, voice.Id, text, CreateKey(versionId, activityId, slot, locale, voice.Id, text)));
                    }
                }
            }
        }

        return jobs;
    }

    public static string CreateKey(Guid versionId, string activityId, string slot, string locale, Guid voiceId, string text) =>
        $"media/audio/tts/{versionId:D}/{activityId}.{slot}.{locale}.{voiceId:D}.{TextHash(text)}.opus";

    private static IEnumerable<(string Slot, string PropertyName)> SpokenFields(JsonElement activity)
    {
        yield return (PromptSlot, "prompt");
        if (StringProperty(activity, "type") == ListenAndPickType)
        {
            yield return (TargetSlot, "targetCaption");
        }
    }

    private static string? LocalizedText(JsonElement activity, string propertyName, string locale)
    {
        if (!activity.TryGetProperty(propertyName, out var localized)
            || localized.ValueKind != JsonValueKind.Object
            || !localized.TryGetProperty(locale, out var text)
            || text.ValueKind != JsonValueKind.String)
        {
            return null;
        }

        var value = text.GetString();
        return string.IsNullOrWhiteSpace(value) ? null : value;
    }

    private static string? StringProperty(JsonElement element, string propertyName) =>
        element.TryGetProperty(propertyName, out var property) && property.ValueKind == JsonValueKind.String
            ? property.GetString()
            : null;

    private static string TextHash(string text)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(text));
        return Convert.ToHexString(hash)[..TextHashLength].ToLowerInvariant();
    }
}
