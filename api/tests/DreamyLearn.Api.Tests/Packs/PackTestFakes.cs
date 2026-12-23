using System.Collections.Concurrent;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Packs;

namespace DreamyLearn.Api.Tests.Packs;

public sealed class RecordingMediaStorage : IMediaStorage
{
    public ConcurrentDictionary<string, byte[]> Saved { get; } = new(StringComparer.Ordinal);

    public async Task SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer, cancellationToken);
        Saved[key] = buffer.ToArray();
    }

    public Task<Stream?> OpenReadAsync(string key, CancellationToken cancellationToken) =>
        Task.FromResult<Stream?>(Saved.TryGetValue(key, out var content) ? new MemoryStream(content) : null);

    public Task DeleteAsync(string key, CancellationToken cancellationToken)
    {
        Saved.TryRemove(key, out _);
        return Task.CompletedTask;
    }
}

public sealed class FakePackSourceReader(IReadOnlyDictionary<string, byte[]> files) : IPackSourceReader
{
    public Task<byte[]> ReadAsync(string key, CancellationToken cancellationToken) =>
        Task.FromResult(files.TryGetValue(key, out var content) ? content : throw new FileNotFoundException(key));
}
