using System.Text;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Tts;

namespace DreamyLearn.Api.Tests.Tts;

public sealed class FakeTextToSpeech : ITextToSpeech
{
    public const string FailMarker = "FAIL";

    private int _calls;

    public int Calls => _calls;

    public Task<byte[]> SynthesizeAsync(string text, Voice voice, CancellationToken cancellationToken)
    {
        Interlocked.Increment(ref _calls);
        if (text.Contains(FailMarker, StringComparison.Ordinal))
        {
            throw new InvalidOperationException("Provider rejected the text.");
        }

        return Task.FromResult(Encoding.UTF8.GetBytes($"speech:{text}"));
    }
}

public sealed class FakeAudioEncoder : IAudioEncoder
{
    private static readonly byte[] _prefix = Encoding.UTF8.GetBytes("opus:");

    public Task<byte[]> ToOpusAsync(byte[] audio, CancellationToken cancellationToken) =>
        Task.FromResult(_prefix.Concat(audio).ToArray());
}
