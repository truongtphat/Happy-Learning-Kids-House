using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Voices;

public sealed record VoiceRequest(
    string? Name,
    string? Locale,
    string? Kind,
    string? TtsProviderVoice,
    string? Accent,
    string? SampleUrl);

public sealed record VoiceResponse(
    Guid Id,
    string Name,
    string Locale,
    string? Accent,
    string Kind,
    string? TtsProviderVoice,
    string? SampleUrl,
    bool Active);

public static class VoiceRequestValidator
{
    public const string InvalidVoice = "invalid_voice";

    private const int MaxNameLength = 60;
    private const int MaxTtsProviderVoiceLength = 100;
    private const int MaxAccentLength = 40;
    private const int MaxSampleUrlLength = 500;
    private const string HttpsScheme = "https";

    private static readonly string[] _supportedLocales = ["en", "vi"];

    public static IReadOnlyList<string> Validate(VoiceRequest request, Func<Uri, bool> isAllowedSampleHost) =>
        IsValid(request, isAllowedSampleHost) ? [] : [InvalidVoice];

    public static bool IsValid(VoiceRequest request, Func<Uri, bool> isAllowedSampleHost)
    {
        if (!IsLength(request.Name, 1, MaxNameLength)
            || request.Locale is null
            || !_supportedLocales.Contains(request.Locale)
            || !TryParseKind(request.Kind, out var kind))
        {
            return false;
        }

        if (kind == VoiceKind.Tts
            ? !IsLength(request.TtsProviderVoice, 1, MaxTtsProviderVoiceLength)
            : request.TtsProviderVoice is not null)
        {
            return false;
        }

        if (request.Accent is not null && request.Accent.Length > MaxAccentLength)
        {
            return false;
        }

        return request.SampleUrl is null || IsAllowedSampleUrl(request.SampleUrl, isAllowedSampleHost);
    }

    public static bool TryParseKind(string? value, out VoiceKind kind)
    {
        switch (value)
        {
            case "human":
                kind = VoiceKind.Human;
                return true;
            case "tts":
                kind = VoiceKind.Tts;
                return true;
            default:
                kind = default;
                return false;
        }
    }

    public static string ToWireName(VoiceKind kind) => kind == VoiceKind.Human ? "human" : "tts";

    private static bool IsLength(string? value, int min, int max) =>
        value is not null && value.Trim().Length >= min && value.Trim().Length <= max;

    private static bool IsAllowedSampleUrl(string sampleUrl, Func<Uri, bool> isAllowedSampleHost)
    {
        if (sampleUrl.Length > MaxSampleUrlLength
            || !Uri.TryCreate(sampleUrl, UriKind.Absolute, out var uri)
            || uri.Scheme != HttpsScheme)
        {
            return false;
        }

        return isAllowedSampleHost(uri);
    }
}
