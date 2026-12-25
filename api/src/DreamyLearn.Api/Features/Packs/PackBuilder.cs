using System.Text;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Packs;

public sealed record PackBuildResult(string PackUrl, string PackHash, IReadOnlyList<string> MediaKeys);

public sealed class PackBuilder(DreamyLearnDbContext db, IMediaStorage storage, IPackSourceReader sourceReader)
{
    private const string PacksFolder = "packs";
    private const string LessonFileName = "lesson.json";
    private const string ManifestFileName = "manifest.json";

    public async Task<PackPlan> CheckAsync(Lesson lesson, LessonVersion version, CancellationToken cancellationToken)
    {
        var voices = await db.Voices.AsNoTracking().ToListAsync(cancellationToken);
        // Whoever worked on this lesson may use their own uploads in it, nobody else's.
        var makers = await db.LessonVersions
            .Where(earlier => earlier.LessonId == lesson.Id && earlier.Version <= version.Version && earlier.AuthorId != null)
            .Select(earlier => earlier.AuthorId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);
        var images = await db.MediaAssets.AsNoTracking().UsableBy(makers).Where(asset => asset.Kind == MediaKind.Image).ToListAsync(cancellationToken);
        var audio = await db.MediaAssets.AsNoTracking().UsableBy(makers).Where(asset => asset.Kind == MediaKind.Audio).ToListAsync(cancellationToken);

        return PackPlanner.Plan(lesson.Slug, version.Id, version.ContentJson, voices, images, audio);
    }

    public async Task<PackBuildResult> BuildAsync(Lesson lesson, LessonVersion version, CancellationToken cancellationToken)
    {
        if (version.PackUrl is not null)
        {
            throw new PackBuildException(PackErrorCodes.PackExists, StatusCodes.Status409Conflict);
        }

        var plan = await CheckAsync(lesson, version, cancellationToken);
        if (plan.MissingMedia.Count > 0)
        {
            throw new PackBuildException(PackErrorCodes.MissingMedia, StatusCodes.Status409Conflict, plan.MissingMedia);
        }

        if (!PackPlanner.FitsBudget(plan))
        {
            throw new PackBuildException(PackErrorCodes.PackTooLarge, StatusCodes.Status409Conflict);
        }

        var folder = $"{PacksFolder}/{lesson.Slug}/v{version.Version}";
        foreach (var file in plan.Files.Where(file => file.Kind != PackFileKind.Lesson))
        {
            var content = await sourceReader.ReadAsync(file.SourceKey!, cancellationToken);
            await SaveAsync($"{folder}/{file.Path}", content, cancellationToken);
        }

        await SaveAsync($"{folder}/{LessonFileName}", Encoding.UTF8.GetBytes(plan.LessonJson), cancellationToken);

        var manifest = PackManifestWriter.Write(lesson.Slug, version.Version, ManifestEntries(plan));
        await SaveAsync($"{folder}/{ManifestFileName}", manifest, cancellationToken);

        return new PackBuildResult($"{folder}/{ManifestFileName}", PackManifestWriter.Hash(manifest), plan.Files.Select(file => file.SourceKey).OfType<string>().ToList());
    }

    private static IEnumerable<PackManifestFile> ManifestEntries(PackPlan plan) =>
        plan.Files.Select(file => new PackManifestFile(file.Path, file.Bytes, file.Kind, file.Lang, file.VoiceId))
            .Prepend(new PackManifestFile(LessonFileName, Encoding.UTF8.GetByteCount(plan.LessonJson), PackFileKind.Lesson, null, null));

    private Task SaveAsync(string key, byte[] content, CancellationToken cancellationToken)
    {
        using var stream = new MemoryStream(content);
        return storage.SaveAsync(key, stream, ContentTypeFor(key), cancellationToken);
    }

    private static string ContentTypeFor(string key) => Path.GetExtension(key).ToLowerInvariant() switch
    {
        ".json" => "application/json",
        ".webp" => "image/webp",
        ".png" => "image/png",
        ".jpg" or ".jpeg" => "image/jpeg",
        ".opus" => "audio/ogg",
        ".webm" => "audio/webm",
        ".mp3" => "audio/mpeg",
        _ => "application/octet-stream",
    };
}
