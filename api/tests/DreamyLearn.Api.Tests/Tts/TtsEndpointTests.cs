using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Tts;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Tts;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class TtsEndpointTests(PostgresApiFactory factory)
{
    private sealed record PlanItem(string ActivityId, string Slot, string Locale, Guid VoiceId, string Text, string Key, bool Exists);

    [Fact]
    public async Task GenerateAnswers503WhenProviderIsNotConfigured()
    {
        var version = await TtsTestData.SeedVersionAsync(factory, TtsTestData.PromptContent);
        await TtsTestData.SeedVoiceAsync(factory, "en");
        var reviewer = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        using var reviewerClient = await StaffTestAccounts.SignInAsync(factory, reviewer);

        using var response = await reviewerClient.PostAsync(TtsPath(version), null, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Contains("tts_not_configured", await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task AuthorCannotGenerate()
    {
        var version = await TtsTestData.SeedVersionAsync(factory, TtsTestData.PromptContent);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(factory, author);

        using var response = await authorClient.PostAsync(TtsPath(version), null, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task PlanListsJobsWithExistsFlag()
    {
        var version = await TtsTestData.SeedVersionAsync(factory, TtsTestData.PromptContent);
        var voice = await TtsTestData.SeedVoiceAsync(factory, "en");
        var expectedKey = TtsPlanner.CreateKey(version.Id, "a1", "prompt", "en", voice.Id, "Hello");
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(factory, author);
        var cancellationToken = TestContext.Current.CancellationToken;

        using var before = await authorClient.GetAsync($"{TtsPath(version)}/plan", cancellationToken);
        var beforeItems = await ApiTestClient.ReadAsync<List<PlanItem>>(before);
        await StoreAssetAsync(expectedKey);
        using var after = await authorClient.GetAsync($"{TtsPath(version)}/plan", cancellationToken);
        var afterItems = await ApiTestClient.ReadAsync<List<PlanItem>>(after);

        Assert.Equal(HttpStatusCode.OK, before.StatusCode);
        Assert.Contains(beforeItems, item => item.Key == expectedKey && !item.Exists && item.Text == "Hello");
        Assert.Contains(afterItems, item => item.Key == expectedKey && item.Exists);
    }

    private static string TtsPath(LessonVersion version) =>
        $"/staff/lessons/{version.LessonId}/versions/{version.Version}/tts";

    private async Task StoreAssetAsync(string key)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        db.MediaAssets.Add(new MediaAsset
        {
            Id = Guid.CreateVersion7(),
            R2Key = key,
            Kind = MediaKind.Audio,
            Bytes = 1,
        });
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    }
}
