using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Tts;

// The real provider needs a key that is not yet provisioned; until then the endpoint answers 503.
public sealed class UnconfiguredTextToSpeech : ITextToSpeech
{
    public Task<byte[]> SynthesizeAsync(string text, Voice voice, CancellationToken cancellationToken) =>
        throw new TtsNotConfiguredException();
}

public sealed class TtsNotConfiguredException : InvalidOperationException
{
    public TtsNotConfiguredException()
        : base("Text-to-speech is not configured.")
    {
    }
}
