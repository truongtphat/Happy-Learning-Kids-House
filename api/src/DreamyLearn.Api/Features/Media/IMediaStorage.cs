namespace DreamyLearn.Api.Features.Media;

public interface IMediaStorage
{
    Task SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken);

    // Null when nothing is stored under the key.
    Task<Stream?> OpenReadAsync(string key, CancellationToken cancellationToken);

    Task DeleteAsync(string key, CancellationToken cancellationToken);
}
