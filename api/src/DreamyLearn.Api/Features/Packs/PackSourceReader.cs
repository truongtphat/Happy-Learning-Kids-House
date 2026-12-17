namespace DreamyLearn.Api.Features.Packs;

// Reads media that is already stored, so a pack can copy it. IMediaStorage only writes; reads live here until it grows a read method.
public interface IPackSourceReader
{
    Task<byte[]> ReadAsync(string key, CancellationToken cancellationToken);
}

public sealed class LocalPackSourceReader : IPackSourceReader
{
    private readonly string _root;

    public LocalPackSourceReader(string root)
    {
        _root = Path.GetFullPath(root);
    }

    public Task<byte[]> ReadAsync(string key, CancellationToken cancellationToken)
    {
        var path = Path.GetFullPath(Path.Combine(_root, key));
        if (!path.StartsWith(_root + Path.DirectorySeparatorChar, StringComparison.Ordinal))
        {
            throw new ArgumentException("Media key resolves outside the storage root.", nameof(key));
        }

        return File.ReadAllBytesAsync(path, cancellationToken);
    }
}
