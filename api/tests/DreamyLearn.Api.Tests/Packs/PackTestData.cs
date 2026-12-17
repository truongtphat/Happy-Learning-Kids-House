using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Lessons;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Packs;

public static class PackTestData
{
    public const string LetterImageName = "0190f2a0-0000-7000-8000-000000000001.webp";

    public static string ContentWithImage(string imageName) =>
        $$"""{"activities":[{"id":"a1","type":"tap-choice","prompt":{"en":"Tap A","vi":"Cham A"},"choices":[{"id":"c1","image":"{{imageName}}","label":"A","correct":true}]}]}""";

    public static async Task<(Lesson Lesson, LessonVersion Version)> SeedVersionAsync(PostgresApiFactory factory, string contentJson)
    {
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var lesson = await db.Lessons.AsNoTracking().FirstAsync(candidate => candidate.Id == lessonId, TestContext.Current.CancellationToken);
        var version = new LessonVersion
        {
            Id = Guid.NewGuid(),
            LessonId = lessonId,
            Version = 1,
            ContentJson = contentJson,
            Status = LessonVersionStatus.Draft,
        };
        db.LessonVersions.Add(version);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);

        return (lesson, version);
    }

    public static async Task AddImageAsync(PostgresApiFactory factory, string storedKey, long bytes)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        db.MediaAssets.Add(new MediaAsset
        {
            Id = Guid.CreateVersion7(),
            R2Key = storedKey,
            Kind = MediaKind.Image,
            Bytes = bytes,
        });
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    }

    public static async Task<LessonVersion> ReloadVersionAsync(PostgresApiFactory factory, Guid versionId)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        return await db.LessonVersions.AsNoTracking().FirstAsync(candidate => candidate.Id == versionId, TestContext.Current.CancellationToken);
    }
}
