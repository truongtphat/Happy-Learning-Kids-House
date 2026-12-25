using System.ComponentModel;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Tts;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Protocol;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Tools.Lessons;

[McpServerToolType]
public sealed class AudioTools(DreamyLearnDbContext db)
{
    public const int PageSize = 20;

    private static readonly Dictionary<string, string> _recordingFields = new(StringComparer.Ordinal)
    {
        [TtsPlanner.PromptSlot] = "promptAudio",
        [TtsPlanner.TargetSlot] = "targetAudio",
    };

    [ForArea(AiAreas.Sound, AiAreas.Lessons)]
    [McpServerTool(Name = "list_missing_audio", Title = "List texts without a recording", ReadOnly = true, OpenWorld = false)]
    [Description("Texts of published lessons that are read aloud and have no recording yet. The app shows the text instead, so nothing is broken. "
        + "Looks at 20 lessons; ask again with nextCursor for more.")]
    public async Task<CallToolResult> ListMissingAudioAsync(
        [Description("nextCursor of the answer before.")] Guid? cursor = null,
        CancellationToken cancellationToken = default)
    {
        var published = await (
            from lesson in db.Lessons.AsNoTracking()
            join version in db.LessonVersions on
                new { LessonId = lesson.Id, Number = lesson.CurrentPublishedVersion } equals new { version.LessonId, Number = (int?)version.Version }
            where cursor == null || lesson.Id > cursor
            orderby lesson.Id
            select new { lesson.Id, lesson.Slug, VersionId = version.Id, version.ContentJson }).Take(PageSize + 1).ToListAsync(cancellationToken);
        var voices = await db.Voices.AsNoTracking().ToListAsync(cancellationToken);
        var texts = published.Take(PageSize).ToDictionary(lesson => lesson.Id, lesson => SpokenText.Of(lesson.VersionId, lesson.ContentJson, voices));
        var keys = texts.Values.SelectMany(list => list).SelectMany(text => text.Keys).ToList();
        var recorded = await db.MediaAssets.AsNoTracking()
            .Where(asset => asset.Kind == MediaKind.Audio && keys.Contains(asset.R2Key))
            .Select(asset => asset.R2Key)
            .ToHashSetAsync(cancellationToken);

        return ToolAnswer.Of(new
        {
            lessons = published.Take(PageSize)
                .Select(lesson => new
                {
                    lessonId = lesson.Id,
                    lesson.Slug,
                    content = texts[lesson.Id]
                        .Where(text => !text.IsInContent && !text.Keys.Any(recorded.Contains))
                        .Select(text => new { text.ActivityId, text.Slot, text.Language, text.Text })
                        .ToList(),
                })
                .Where(lesson => lesson.content.Count > 0),
            nextCursor = published.Count > PageSize ? published[PageSize - 1].Id : (Guid?)null,
            note = ToolAnswer.ContentNote,
        });
    }

    /// <param name="Keys">Where a recording by each voice would be.</param>
    /// <param name="IsInContent">The lesson itself names a recording.</param>
    private sealed record SpokenText(string ActivityId, string Slot, string Language, string Text, IReadOnlyList<string> Keys, bool IsInContent)
    {
        // Finds the texts also while there is no voice at all.
        private static readonly List<Voice> _anyVoice = Languages.SupportedLanguages.All
            .Select(language => new Voice { Id = Guid.Empty, Name = string.Empty, Locale = language, Kind = VoiceKind.Tts, Active = true })
            .ToList();

        public static List<SpokenText> Of(Guid versionId, string contentJson, IReadOnlyList<Voice> voices)
        {
            var content = JsonElement.Parse(contentJson);
            return TtsPlanner.Plan(versionId, contentJson, [.. voices, .. _anyVoice])
                .GroupBy(job => (job.ActivityId, job.Slot, job.Locale, job.Text))
                .Select(group => new SpokenText(
                    group.Key.ActivityId,
                    group.Key.Slot,
                    group.Key.Locale,
                    group.Key.Text,
                    group.Select(job => job.Key).ToList(),
                    HasRecording(content, group.Key.ActivityId, _recordingFields[group.Key.Slot], group.Key.Locale)))
                .ToList();
        }

        private static bool HasRecording(JsonElement content, string activityId, string field, string language) =>
            content.GetProperty("activities").EnumerateArray().Any(activity =>
                activity.TryGetProperty("id", out var id) && id.ValueEquals(activityId)
                && activity.TryGetProperty(field, out var recordings) && recordings.ValueKind == JsonValueKind.Object
                && recordings.TryGetProperty(language, out var voices) && voices.ValueKind == JsonValueKind.Object
                && voices.EnumerateObject().Any());
    }
}
