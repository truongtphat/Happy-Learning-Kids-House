using DreamyLearn.Api.Features.Voices;

namespace DreamyLearn.Api.Tests.Voices;

public sealed class VoiceRequestsTests
{
    private const string AllowedHost = "media.example.com";
    private static readonly Func<Uri, bool> _allowAllowedHost = uri => uri.Host == AllowedHost;
    private static readonly Func<Uri, bool> _allowNoHost = _ => false;

    [Fact]
    public void ValidTtsVoicePasses()
    {
        var request = Valid() with { Kind = "tts", TtsProviderVoice = "provider-voice-1" };

        Assert.Empty(VoiceRequestValidator.Validate(request, _allowAllowedHost));
    }

    [Fact]
    public void ValidHumanVoicePasses()
    {
        Assert.Empty(VoiceRequestValidator.Validate(Valid(), _allowAllowedHost));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("name-that-is-much-longer-than-sixty-characters-so-it-must-be-refused-by-the-validator")]
    public void NameOutsideOneToSixtyCharsIsRefused(string name)
    {
        Assert.Equal(new[] { VoiceRequestValidator.InvalidVoice }, VoiceRequestValidator.Validate(Valid() with { Name = name }, _allowAllowedHost));
    }

    [Fact]
    public void MissingNameIsRefused()
    {
        Assert.False(VoiceRequestValidator.IsValid(Valid() with { Name = null }, _allowAllowedHost));
    }

    [Theory]
    [InlineData("fr")]
    [InlineData("EN")]
    [InlineData("")]
    public void LocaleOtherThanEnOrViIsRefused(string locale)
    {
        Assert.False(VoiceRequestValidator.IsValid(Valid() with { Locale = locale }, _allowAllowedHost));
    }

    [Theory]
    [InlineData("robot")]
    [InlineData("Human")]
    public void UnknownKindIsRefused(string kind)
    {
        Assert.False(VoiceRequestValidator.IsValid(Valid() with { Kind = kind }, _allowAllowedHost));
    }

    [Fact]
    public void TtsVoiceWithoutProviderVoiceIsRefused()
    {
        Assert.False(VoiceRequestValidator.IsValid(Valid() with { Kind = "tts", TtsProviderVoice = null }, _allowAllowedHost));
    }

    [Fact]
    public void TtsProviderVoiceLongerThanOneHundredCharsIsRefused()
    {
        var request = Valid() with { Kind = "tts", TtsProviderVoice = new string('v', 101) };

        Assert.False(VoiceRequestValidator.IsValid(request, _allowAllowedHost));
    }

    [Fact]
    public void HumanVoiceWithProviderVoiceIsRefused()
    {
        Assert.False(VoiceRequestValidator.IsValid(Valid() with { TtsProviderVoice = "provider-voice-1" }, _allowAllowedHost));
    }

    [Fact]
    public void AccentLongerThanFortyCharsIsRefused()
    {
        Assert.False(VoiceRequestValidator.IsValid(Valid() with { Accent = new string('a', 41) }, _allowAllowedHost));
    }

    [Fact]
    public void SampleUrlOnConfiguredHttpsHostPasses()
    {
        var request = Valid() with { SampleUrl = $"https://{AllowedHost}/samples/voice-1.mp3" };

        Assert.True(VoiceRequestValidator.IsValid(request, _allowAllowedHost));
    }

    [Theory]
    [InlineData("http://media.example.com/samples/voice-1.mp3")]
    [InlineData("ftp://media.example.com/samples/voice-1.mp3")]
    [InlineData("not a url")]
    public void SampleUrlThatIsNotHttpsIsRefused(string sampleUrl)
    {
        Assert.False(VoiceRequestValidator.IsValid(Valid() with { SampleUrl = sampleUrl }, _allowAllowedHost));
    }

    [Fact]
    public void SampleUrlOnAnotherHostIsRefused()
    {
        var request = Valid() with { SampleUrl = "https://elsewhere.example.org/voice-1.mp3" };

        Assert.False(VoiceRequestValidator.IsValid(request, _allowAllowedHost));
    }

    [Fact]
    public void SampleUrlIsRefusedWhenNoMediaHostIsConfigured()
    {
        var request = Valid() with { SampleUrl = $"https://{AllowedHost}/voice-1.mp3" };

        Assert.False(VoiceRequestValidator.IsValid(request, _allowNoHost));
    }

    [Fact]
    public void SampleUrlLongerThanFiveHundredCharsIsRefused()
    {
        var request = Valid() with { SampleUrl = $"https://{AllowedHost}/{new string('a', 490)}.mp3" };

        Assert.False(VoiceRequestValidator.IsValid(request, _allowAllowedHost));
    }

    [Fact]
    public void NullSampleUrlPasses()
    {
        Assert.True(VoiceRequestValidator.IsValid(Valid() with { SampleUrl = null }, _allowNoHost));
    }

    private static VoiceRequest Valid() => new(
        Name: "Lan",
        Locale: "vi",
        Kind: "human",
        TtsProviderVoice: null,
        Accent: "Southern",
        SampleUrl: null);
}
