using System.Security.Cryptography;
using System.Text.Json;

namespace DreamyLearn.Api.Features.Packs;

public enum PackFileKind
{
    Lesson,
    Image,
    Audio,
}

public sealed record PackManifestFile(string Path, long Bytes, PackFileKind Kind, string? Lang, string? VoiceId);

// Pure: the same files in the same order always give the same bytes and hash.
public static class PackManifestWriter
{
    public const int SchemaVersion = 1;

    private static readonly JsonSerializerOptions _options = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull,
    };

    public static byte[] Write(string lessonId, int version, IEnumerable<PackManifestFile> files)
    {
        var manifest = new ManifestDocument(
            SchemaVersion,
            lessonId,
            version,
            files
                .OrderBy(file => file.Kind != PackFileKind.Lesson)
                .ThenBy(file => file.Path, StringComparer.Ordinal)
                .Select(file => new ManifestEntry(file.Path, file.Bytes, KindName(file.Kind), file.Lang, file.VoiceId))
                .ToList());

        return JsonSerializer.SerializeToUtf8Bytes(manifest, _options);
    }

    public static string Hash(ReadOnlySpan<byte> manifestBytes) =>
        Convert.ToHexString(SHA256.HashData(manifestBytes)).ToLowerInvariant();

    private static string KindName(PackFileKind kind) => kind switch
    {
        PackFileKind.Lesson => "lesson",
        PackFileKind.Image => "image",
        PackFileKind.Audio => "audio",
        _ => throw new ArgumentOutOfRangeException(nameof(kind), kind, null),
    };

    private sealed record ManifestDocument(int SchemaVersion, string LessonId, int Version, IReadOnlyList<ManifestEntry> Files);

    private sealed record ManifestEntry(string Path, long Bytes, string Kind, string? Lang, string? VoiceId);
}
