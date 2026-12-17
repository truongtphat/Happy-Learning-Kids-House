using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Tts;

namespace DreamyLearn.Api.Tests.Tts;

public sealed class TtsPlannerTests
{
    private static readonly Guid _versionId = Guid.Parse("0190f0a2-0000-7000-8000-000000000001");

    private const string ListenContent = """
        {"activities":[{"id":"a1","type":"listen-and-pick",
          "prompt":{"en":"Jump","vi":"Nhay"},
          "targetCaption":{"en":"Cat","vi":"Meo"}}]}
        """;

    [Fact]
    public void PlansPromptAndCaptionPerLocaleAndVoice()
    {
        var emma = Tts("en");
        var lan = Tts("vi");

        var jobs = TtsPlanner.Plan(_versionId, ListenContent, [emma, lan]);

        Assert.Equal(4, jobs.Count);
        Assert.Contains(jobs, job => job.Slot == "prompt" && job.Locale == "en" && job.VoiceId == emma.Id && job.Text == "Jump");
        Assert.Contains(jobs, job => job.Slot == "prompt" && job.Locale == "vi" && job.VoiceId == lan.Id && job.Text == "Nhay");
        Assert.Contains(jobs, job => job.Slot == "target" && job.Locale == "en" && job.VoiceId == emma.Id && job.Text == "Cat");
        Assert.Contains(jobs, job => job.Slot == "target" && job.Locale == "vi" && job.VoiceId == lan.Id && job.Text == "Meo");
        Assert.All(jobs, job => Assert.StartsWith($"media/audio/tts/{_versionId:D}/a1.", job.Key, StringComparison.Ordinal));
    }

    [Fact]
    public void SkipsViTextWhenMissing()
    {
        const string englishOnly = """{"activities":[{"id":"a1","type":"tap-choice","prompt":{"en":"Hello"}}]}""";

        var jobs = TtsPlanner.Plan(_versionId, englishOnly, [Tts("en"), Tts("vi")]);

        Assert.Single(jobs);
        Assert.Equal("en", jobs[0].Locale);
    }

    [Fact]
    public void IgnoresHumanInactiveAndOtherLocaleVoices()
    {
        const string englishOnly = """{"activities":[{"id":"a1","type":"tap-choice","prompt":{"en":"Hello"}}]}""";
        var voices = new[]
        {
            Tts("en", kind: VoiceKind.Human),
            Tts("en", active: false),
            Tts("vi"),
        };

        var jobs = TtsPlanner.Plan(_versionId, englishOnly, voices);

        Assert.Empty(jobs);
    }

    [Fact]
    public void CaptionIsOnlyPlannedForListenAndPick()
    {
        const string tapChoiceWithCaption = """{"activities":[{"id":"a1","type":"tap-choice","prompt":{"en":"Hello"},"targetCaption":{"en":"Cat"}}]}""";

        var jobs = TtsPlanner.Plan(_versionId, tapChoiceWithCaption, [Tts("en")]);

        Assert.DoesNotContain(jobs, job => job.Slot == "target");
    }

    [Fact]
    public void KeyChangesWhenTextChanges()
    {
        var voice = Tts("en");
        const string original = """{"activities":[{"id":"a1","type":"tap-choice","prompt":{"en":"Jump"}}]}""";
        const string edited = """{"activities":[{"id":"a1","type":"tap-choice","prompt":{"en":"Jumps"}}]}""";

        var originalKey = TtsPlanner.Plan(_versionId, original, [voice]).Single().Key;
        var repeatedKey = TtsPlanner.Plan(_versionId, original, [voice]).Single().Key;
        var editedKey = TtsPlanner.Plan(_versionId, edited, [voice]).Single().Key;

        Assert.Equal(originalKey, repeatedKey);
        Assert.NotEqual(originalKey, editedKey);
    }

    private static Voice Tts(string locale, bool active = true, VoiceKind kind = VoiceKind.Tts) => new()
    {
        Id = Guid.NewGuid(),
        Name = $"voice-{Guid.NewGuid():N}",
        Locale = locale,
        Kind = kind,
        Active = active,
    };
}
