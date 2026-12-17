using System.Text.Json;
using DreamyLearn.Api.Features.Packs;

namespace DreamyLearn.Api.Tests.Packs;

public sealed class PackManifestWriterTests
{
    private static readonly string[] _expectedPaths = ["lesson.json", "a1-prompt-en-emma.opus", "letter-a.webp"];

    private static readonly PackManifestFile[] _files =
    [
        new("lesson.json", 300, PackFileKind.Lesson, null, null),
        new("letter-a.webp", 1200, PackFileKind.Image, null, null),
        new("a1-prompt-en-emma.opus", 800, PackFileKind.Audio, "en", "voice-1"),
    ];

    [Fact]
    public void ManifestListsLessonImagesAndAudioWithLanguageAndVoice()
    {
        var bytes = PackManifestWriter.Write("lang-alpha-01", 3, _files);

        using var document = JsonDocument.Parse(bytes);
        var root = document.RootElement;
        Assert.Equal("lang-alpha-01", root.GetProperty("lessonId").GetString());
        Assert.Equal(3, root.GetProperty("version").GetInt32());

        var files = root.GetProperty("files").EnumerateArray().ToList();
        Assert.Equal(_expectedPaths, files.Select(file => file.GetProperty("path").GetString()).ToArray());
        Assert.Equal("lesson", files[0].GetProperty("kind").GetString());
        Assert.Equal("audio", files[1].GetProperty("kind").GetString());
        Assert.Equal("en", files[1].GetProperty("lang").GetString());
        Assert.Equal("voice-1", files[1].GetProperty("voiceId").GetString());
        Assert.False(files[2].TryGetProperty("lang", out _));
    }

    [Fact]
    public void HashIsStableForTheSameFiles()
    {
        var first = PackManifestWriter.Hash(PackManifestWriter.Write("lang-alpha-01", 3, _files));
        var second = PackManifestWriter.Hash(PackManifestWriter.Write("lang-alpha-01", 3, _files.Reverse()));

        Assert.Equal(first, second);
        Assert.Matches("^[0-9a-f]{64}$", first);
    }

    [Theory]
    [InlineData("letter-a.webp", true)]
    [InlineData("a1-prompt-en-emma.opus", true)]
    [InlineData("../secret.json", false)]
    [InlineData("folder/file.webp", false)]
    [InlineData("Upper.webp", false)]
    [InlineData("", false)]
    public void FileNamesMustBeFlat(string name, bool expected) =>
        Assert.Equal(expected, PackFileNames.IsValid(name));
}
