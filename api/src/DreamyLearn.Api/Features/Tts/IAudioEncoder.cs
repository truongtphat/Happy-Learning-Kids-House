namespace DreamyLearn.Api.Features.Tts;

public interface IAudioEncoder
{
    Task<byte[]> ToOpusAsync(byte[] audio, CancellationToken cancellationToken);
}
