using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Drafting;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Metrics;
using DreamyLearn.Api.Features.Tts;

namespace DreamyLearn.Api.Tests.Lessons;

// The list itself is compared with the lesson schema by a test of that package.
public sealed class ActivityTypesTests
{
    private const string UnknownType = "karaoke";

    public static TheoryData<string> KnownTypes => [.. ActivityTypes.All];

    [Fact]
    public void KnowsTheFirstFormats() =>
        Assert.Superset(
            new HashSet<string> { "listen-and-pick", "tap-choice", "drag-match", "count-objects", "sequence" },
            ActivityTypes.All.ToHashSet());

    [Theory]
    [MemberData(nameof(KnownTypes))]
    public void EveryFormatCanBeDraftedCountedAndSpoken(string type)
    {
        Assert.Empty(DraftRequestValidator.Validate(Draft(type)));
        Assert.NotNull(CountRetry(type));
        Assert.Contains(PlanSpeech(type), job => job.Slot == TtsPlanner.PromptSlot);
    }

    [Theory]
    [InlineData(UnknownType)]
    [InlineData("Tap-Choice")]
    [InlineData("")]
    public void AnyOtherTypeIsRefused(string type)
    {
        Assert.False(ActivityTypes.Contains(type));
        Assert.Equal([DraftRequestValidator.InvalidActivityType], DraftRequestValidator.Validate(Draft(type)));
        Assert.Null(CountRetry(type));
        Assert.Empty(PlanSpeech(type));
    }

    [Fact]
    public void AMissingTypeIsUnknown()
    {
        Assert.False(ActivityTypes.Contains(null));
        Assert.Empty(ActivityTypes.SpokenFields(null));
    }

    private static DraftRequest Draft(string type) => new(null, "language", 1, [type], "animals");

    private static IReadOnlyList<MetricCounter>? CountRetry(string type) =>
        MetricRules.Parse(
            new MetricsRequest([new MetricCount("activity_retry", type, "phone", "2026-12-24", 1)]),
            new DateTimeOffset(2026, 12, 24, 10, 0, 0, TimeSpan.Zero));

    private static IReadOnlyList<TtsJob> PlanSpeech(string type)
    {
        var content = JsonSerializer.Serialize(new
        {
            activities = new[] { new { id = "a1", type, prompt = new { en = "Hello" } } },
        });
        var voice = new Voice { Id = Guid.NewGuid(), Name = "emma", Locale = "en", Kind = VoiceKind.Tts, Active = true };
        return TtsPlanner.Plan(Guid.NewGuid(), content, [voice]);
    }
}
