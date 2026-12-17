using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Tts;
using DreamyLearn.Api.Tests.Integration;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Tts;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class TtsGeneratorTests(PostgresApiFactory factory) : IDisposable
{
    private readonly TempMediaRoot _media = new();

    [Fact]
    public async Task GeneratesAssetsAndSkipsExistingOnSecondRun()
    {
        await TtsTestData.SeedVoiceAsync(factory, "en");
        await TtsTestData.SeedVoiceAsync(factory, "vi");
        var version = await TtsTestData.SeedVersionAsync(factory, TtsTestData.PromptContent);
        using var scope = factory.Services.CreateScope();
        var speech = new FakeTextToSpeech();
        var generator = CreateGenerator(scope, speech);

        var first = await generator.GenerateAsync(version, TestContext.Current.CancellationToken);
        var callsAfterFirst = speech.Calls;
        var second = await generator.GenerateAsync(version, TestContext.Current.CancellationToken);

        Assert.Empty(first.Failed);
        Assert.True(first.Generated >= 2);
        Assert.Equal(first.Generated, await StoredAssetCountAsync(scope, version));
        Assert.Equal(first.Generated, callsAfterFirst);
        Assert.Equal(0, second.Generated);
        Assert.Equal(first.Generated + first.Skipped, second.Skipped);
        Assert.Empty(second.Failed);
        Assert.Equal(callsAfterFirst, speech.Calls);
    }

    [Fact]
    public async Task ReportsFailingJobWhileOthersSucceed()
    {
        await TtsTestData.SeedVoiceAsync(factory, "en");
        await TtsTestData.SeedVoiceAsync(factory, "vi");
        var version = await TtsTestData.SeedVersionAsync(factory, TtsTestData.FailingContent);
        using var scope = factory.Services.CreateScope();
        var generator = CreateGenerator(scope, new FakeTextToSpeech());
        var plan = await generator.PlanAsync(version, TestContext.Current.CancellationToken);
        var failingKeys = plan.Where(entry => entry.Job.Text.Contains(FakeTextToSpeech.FailMarker, StringComparison.Ordinal))
            .Select(entry => entry.Job.Key)
            .ToHashSet();

        var result = await generator.GenerateAsync(version, TestContext.Current.CancellationToken);

        Assert.NotEmpty(failingKeys);
        Assert.Equal(failingKeys, result.Failed.Select(failure => failure.Key).ToHashSet());
        Assert.All(result.Failed, failure => Assert.Equal(TtsGenerator.GenerationFailedCode, failure.Code));
        Assert.True(result.Generated > 0);

        var afterRun = await generator.PlanAsync(version, TestContext.Current.CancellationToken);
        Assert.All(afterRun, entry => Assert.Equal(!failingKeys.Contains(entry.Job.Key), entry.Exists));
    }

    public void Dispose() => _media.Dispose();

    private TtsGenerator CreateGenerator(IServiceScope scope, ITextToSpeech speech) => new(
        scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>(),
        speech,
        new FakeAudioEncoder(),
        new LocalMediaStorage(_media.Path));

    private static Task<int> StoredAssetCountAsync(IServiceScope scope, LessonVersion version)
    {
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var prefix = $"media/audio/tts/{version.Id:D}/";
        return db.MediaAssets.CountAsync(asset => asset.R2Key.StartsWith(prefix), TestContext.Current.CancellationToken);
    }
}
