using System.Text;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Tts;

namespace DreamyLearn.Api.Features.Packs;

public sealed record PackPlanFile(string Path, string? SourceKey, PackFileKind Kind, long Bytes, string? Lang, string? VoiceId);

public sealed record PackPlan(
    string LessonJson,
    IReadOnlyList<PackPlanFile> Files,
    IReadOnlyList<string> MissingMedia,
    long LargestVariantBytes)
{
    public long TotalBytes => Encoding.UTF8.GetByteCount(LessonJson) + Files.Sum(file => file.Bytes);
}

// Pure: turns lesson content plus the media rows it refers to into the files a pack needs.
public static class PackPlanner
{
    public const long MaxVariantBytes = 800 * 1024;

    private const string LessonFileName = "lesson.json";
    private const string ImageKey = "image";
    private const string LessonIdKey = "lessonId";
    private const string ActivitiesKey = "activities";
    private const string ActivityIdKey = "id";
    private const string PromptAudioKey = "promptAudio";
    private const string TargetAudioKey = "targetAudio";
    private const int VoiceIdPrefixLength = 8;

    public static PackPlan Plan(
        string lessonSlug,
        Guid versionId,
        string contentJson,
        IReadOnlyList<Voice> voices,
        IReadOnlyList<MediaAsset> imageAssets,
        IReadOnlyList<MediaAsset> audioAssets)
    {
        if (!PackFileNames.IsValid(lessonSlug))
        {
            throw new PackBuildException(PackErrorCodes.InvalidFileName, StatusCodes.Status400BadRequest);
        }

        var root = JsonNode.Parse(contentJson) as JsonObject
            ?? throw new InvalidOperationException("Lesson content must be a JSON object.");
        root[LessonIdKey] = lessonSlug;

        var files = new Dictionary<string, PackPlanFile>(StringComparer.Ordinal);
        var missing = new List<string>();

        AddImages(root, imageAssets, files, missing);
        AddHumanAudio(root, audioAssets, files, missing);
        AddTtsAudio(root, versionId, contentJson, voices, audioAssets, files);

        var lessonJson = root.ToJsonString();
        var lessonBytes = Encoding.UTF8.GetByteCount(lessonJson);
        var ordered = files.Values.ToList();

        return new PackPlan(
            lessonJson,
            ordered,
            missing.Distinct(StringComparer.Ordinal).ToList(),
            LargestVariantBytes(lessonBytes, ordered));
    }

    public static bool FitsBudget(PackPlan plan) => plan.LargestVariantBytes <= MaxVariantBytes;

    // A device downloads the lesson, its images and one language and voice of audio, so that is the size that counts.
    private static long LargestVariantBytes(long lessonBytes, IReadOnlyList<PackPlanFile> files)
    {
        var shared = lessonBytes + files.Where(file => file.Kind == PackFileKind.Image).Sum(file => file.Bytes);
        var variants = files
            .Where(file => file.Kind == PackFileKind.Audio)
            .GroupBy(file => (file.Lang, file.VoiceId))
            .Select(group => shared + group.Sum(file => file.Bytes));

        return variants.Prepend(shared).Max();
    }

    private static void AddImages(JsonObject root, IReadOnlyList<MediaAsset> imageAssets, Dictionary<string, PackPlanFile> files, List<string> missing)
    {
        foreach (var name in ImageNames(root).Distinct(StringComparer.Ordinal))
        {
            RequireValidName(name);
            var asset = FindAssetByName(imageAssets, name);
            if (asset is null)
            {
                missing.Add(name);
                continue;
            }

            files.TryAdd(name, new PackPlanFile(name, asset.R2Key, PackFileKind.Image, asset.Bytes, null, null));
        }
    }

    // Human audio is referenced by file name in promptAudio and targetAudio; it must exist before publishing.
    private static void AddHumanAudio(JsonObject root, IReadOnlyList<MediaAsset> audioAssets, Dictionary<string, PackPlanFile> files, List<string> missing)
    {
        foreach (var activity in Activities(root))
        {
            foreach (var audioField in new[] { PromptAudioKey, TargetAudioKey })
            {
                if (activity[audioField] is not JsonObject byLocale)
                {
                    continue;
                }

                foreach (var (locale, byVoice) in byLocale.Select(pair => (pair.Key, pair.Value)))
                {
                    if (byVoice is not JsonObject voices)
                    {
                        continue;
                    }

                    foreach (var (voiceKey, nameNode) in voices.Select(pair => (pair.Key, pair.Value)))
                    {
                        var name = nameNode?.GetValue<string>() ?? string.Empty;
                        RequireValidName(name);
                        var asset = FindAssetByName(audioAssets, name);
                        if (asset is null)
                        {
                            missing.Add(name);
                            continue;
                        }

                        files.TryAdd(name, new PackPlanFile(name, asset.R2Key, PackFileKind.Audio, asset.Bytes, locale, voiceKey));
                    }
                }
            }
        }
    }

    // Generated speech is filled in only where the content has no entry yet; a missing file leaves the text fallback.
    private static void AddTtsAudio(
        JsonObject root,
        Guid versionId,
        string contentJson,
        IReadOnlyList<Voice> voices,
        IReadOnlyList<MediaAsset> audioAssets,
        Dictionary<string, PackPlanFile> files)
    {
        var assetsByKey = audioAssets.ToDictionary(asset => asset.R2Key, StringComparer.Ordinal);
        var activitiesById = Activities(root)
            .Where(activity => activity[ActivityIdKey] is JsonValue)
            .GroupBy(activity => activity[ActivityIdKey]!.GetValue<string>(), StringComparer.Ordinal)
            .ToDictionary(group => group.Key, group => group.First(), StringComparer.Ordinal);

        foreach (var job in TtsPlanner.Plan(versionId, contentJson, voices))
        {
            if (!assetsByKey.TryGetValue(job.Key, out var asset))
            {
                continue;
            }

            var voiceKey = job.VoiceId.ToString("D");
            var fileName = $"{job.ActivityId}-{job.Slot}-{job.Locale}-{job.VoiceId.ToString("N")[..VoiceIdPrefixLength]}.opus";
            RequireValidName(fileName);

            if (!activitiesById.TryGetValue(job.ActivityId, out var activity))
            {
                continue;
            }

            var field = job.Slot == TtsPlanner.PromptSlot ? PromptAudioKey : TargetAudioKey;
            if (HasEntry(activity, field, job.Locale, voiceKey))
            {
                continue;
            }

            SetEntry(activity, field, job.Locale, voiceKey, fileName);
            files.TryAdd(fileName, new PackPlanFile(fileName, asset.R2Key, PackFileKind.Audio, asset.Bytes, job.Locale, voiceKey));
        }
    }

    private static IEnumerable<JsonObject> Activities(JsonObject root) =>
        root[ActivitiesKey] is JsonArray activities
            ? activities.OfType<JsonObject>()
            : [];

    private static IEnumerable<string> ImageNames(JsonNode? node)
    {
        switch (node)
        {
            case JsonObject obj:
                foreach (var (key, child) in obj.Select(pair => (pair.Key, pair.Value)))
                {
                    if (key == ImageKey && child is JsonValue value && value.TryGetValue(out string? name) && name is not null)
                    {
                        yield return name;
                    }
                    else
                    {
                        foreach (var nested in ImageNames(child))
                        {
                            yield return nested;
                        }
                    }
                }

                break;
            case JsonArray array:
                foreach (var item in array)
                {
                    foreach (var nested in ImageNames(item))
                    {
                        yield return nested;
                    }
                }

                break;
        }
    }

    private static MediaAsset? FindAssetByName(IReadOnlyList<MediaAsset> assets, string name) =>
        assets.FirstOrDefault(asset => asset.R2Key == name || asset.R2Key.EndsWith("/" + name, StringComparison.Ordinal));

    private static void RequireValidName(string name)
    {
        if (!PackFileNames.IsValid(name))
        {
            throw new PackBuildException(PackErrorCodes.InvalidFileName, StatusCodes.Status400BadRequest);
        }
    }

    private static bool HasEntry(JsonObject activity, string field, string locale, string voiceKey) =>
        activity[field] is JsonObject byLocale
        && byLocale[locale] is JsonObject byVoice
        && byVoice.ContainsKey(voiceKey);

    private static void SetEntry(JsonObject activity, string field, string locale, string voiceKey, string fileName)
    {
        var byLocale = activity[field] as JsonObject ?? new JsonObject();
        activity[field] = byLocale;
        var byVoice = byLocale[locale] as JsonObject ?? new JsonObject();
        byLocale[locale] = byVoice;
        byVoice[voiceKey] = fileName;
    }
}
