using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Lessons;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Tts;

public static class TtsTestData
{
    public const string PromptContent = """
        {"activities":[{"id":"a1","type":"tap-choice","prompt":{"en":"Hello","vi":"Xin chao"}}]}
        """;

    public const string FailingContent = """
        {"activities":[
          {"id":"a1","type":"tap-choice","prompt":{"en":"Hello"}},
          {"id":"a2","type":"tap-choice","prompt":{"en":"FAIL this one"}}
        ]}
        """;

    public static async Task<LessonVersion> SeedVersionAsync(PostgresApiFactory factory, string contentJson)
    {
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var version = new LessonVersion
        {
            Id = Guid.CreateVersion7(),
            LessonId = lessonId,
            Version = 1,
            ContentJson = contentJson,
            Status = LessonVersionStatus.Draft,
        };
        db.LessonVersions.Add(version);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return version;
    }

    public static async Task<Voice> SeedVoiceAsync(PostgresApiFactory factory, string locale, VoiceKind kind = VoiceKind.Tts, bool active = true)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var voice = new Voice
        {
            Id = Guid.NewGuid(),
            Name = $"voice-{Guid.NewGuid():N}",
            Locale = locale,
            Kind = kind,
            Active = active,
        };
        db.Voices.Add(voice);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return voice;
    }
}

// A throwaway media root per test; removed on dispose.
public sealed class TempMediaRoot : IDisposable
{
    public TempMediaRoot()
    {
        Path = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "dl-tts-tests", Guid.NewGuid().ToString("N"));
    }

    public string Path { get; }

    public void Dispose()
    {
        if (Directory.Exists(Path))
        {
            Directory.Delete(Path, recursive: true);
        }
    }
}
