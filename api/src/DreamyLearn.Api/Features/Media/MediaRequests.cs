using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Media;

public sealed record MediaUploadRequest(string? Kind, string? Locale, string? VoiceId, string? Name = null);

public sealed record MediaListQuery(string? Kind, string? Locale);

public static class MediaRequestValidator
{
    public const string MissingFile = "missing_file";
    public const string InvalidKind = "invalid_kind";
    public const string InvalidLocale = "invalid_locale";
    public const string InvalidVoiceId = "invalid_voice_id";
    public const string InvalidName = "invalid_name";
    public const string FileTooLarge = "file_too_large";

    public const long MaxImageBytes = 2 * 1024 * 1024;
    public const long MaxAudioBytes = 3 * 1024 * 1024;
    public const int MaxListedMedia = 200;

    // The multipart body also carries the form fields, so the transport limit sits above the largest file.
    public const long MaxUploadBodyBytes = MaxAudioBytes + 64 * 1024;

    public static IReadOnlyList<string> ValidateUpload(MediaUploadRequest request, bool hasFile)
    {
        var errors = new List<string>();
        if (!hasFile)
        {
            errors.Add(MissingFile);
        }

        if (!TryParseKind(request.Kind, out _))
        {
            errors.Add(InvalidKind);
        }

        if (request.Locale is not null && !IsSupportedLocale(request.Locale))
        {
            errors.Add(InvalidLocale);
        }

        if (request.VoiceId is not null && !Guid.TryParse(request.VoiceId, out _))
        {
            errors.Add(InvalidVoiceId);
        }

        if (request.Name is not null && (request.Name.Length > MediaAsset.MaxNameLength || request.Name.Any(char.IsControl)))
        {
            errors.Add(InvalidName);
        }

        return errors;
    }

    public static IReadOnlyList<string> ValidateListQuery(MediaListQuery query)
    {
        var errors = new List<string>();
        if (query.Kind is not null && !TryParseKind(query.Kind, out _))
        {
            errors.Add(InvalidKind);
        }

        if (query.Locale is not null && !IsSupportedLocale(query.Locale))
        {
            errors.Add(InvalidLocale);
        }

        return errors;
    }

    public static bool IsTooLarge(MediaKind kind, long bytes) => bytes > MaxBytesFor(kind);

    public static long MaxBytesFor(MediaKind kind) => kind == MediaKind.Image ? MaxImageBytes : MaxAudioBytes;

    public static bool TryParseKind(string? value, out MediaKind kind)
    {
        switch (value)
        {
            case "image":
                kind = MediaKind.Image;
                return true;
            case "audio":
                kind = MediaKind.Audio;
                return true;
            default:
                kind = default;
                return false;
        }
    }

    public static string ToWireName(MediaKind kind) => kind == MediaKind.Image ? "image" : "audio";

    private static bool IsSupportedLocale(string locale) => locale is "en" or "vi";
}
