using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Tts;

// Returns the provider's raw speech (WAV or PCM); IAudioEncoder turns it into the stored format.
public interface ITextToSpeech
{
    Task<byte[]> SynthesizeAsync(string text, Voice voice, CancellationToken cancellationToken);
}
