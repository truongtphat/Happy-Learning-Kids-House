using System.Text;
using DreamyLearn.Api.Features.Media;

namespace DreamyLearn.Api.Tests.Media;

public sealed class LocalMediaStorageTests : IDisposable
{
    private readonly string _root = Path.Combine(Path.GetTempPath(), "dreamylearn-media-tests", Guid.NewGuid().ToString("N"));

    public void Dispose()
    {
        if (Directory.Exists(_root))
        {
            Directory.Delete(_root, recursive: true);
        }
    }

    [Fact]
    public async Task SavesAndDeletesAFileUnderTheRoot()
    {
        var storage = new LocalMediaStorage(_root);
        const string key = "media/image/test.png";
        using var content = new MemoryStream(Encoding.ASCII.GetBytes("payload"));

        await storage.SaveAsync(key, content, "image/png", TestContext.Current.CancellationToken);
        var savedPath = Path.Combine(_root, key);
        var existedAfterSave = File.Exists(savedPath);

        await storage.DeleteAsync(key, TestContext.Current.CancellationToken);

        Assert.True(existedAfterSave);
        Assert.False(File.Exists(savedPath));
    }

    [Theory]
    [InlineData("../escape.png")]
    [InlineData("media/../../escape.png")]
    [InlineData("/absolute/escape.png")]
    [InlineData("")]
    [InlineData("   ")]
    public async Task RejectsUnsafeKeys(string key)
    {
        var storage = new LocalMediaStorage(_root);
        using var content = new MemoryStream(Encoding.ASCII.GetBytes("payload"));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            storage.SaveAsync(key, content, "image/png", TestContext.Current.CancellationToken));
    }
}
