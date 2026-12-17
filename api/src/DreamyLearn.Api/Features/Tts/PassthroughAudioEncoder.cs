namespace DreamyLearn.Api.Features.Tts;

// Stands in for the ffmpeg Opus encoder until that card lands.
public sealed class PassthroughAudioEncoder : IAudioEncoder
{
    public Task<byte[]> ToOpusAsync(byte[] audio, CancellationToken cancellationToken) => Task.FromResult(audio);
}
