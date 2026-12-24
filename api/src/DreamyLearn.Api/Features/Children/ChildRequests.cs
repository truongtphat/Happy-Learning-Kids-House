using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Features.Children;

public sealed record CreateChildRequest(
    string? Nickname,
    string? AvatarId,
    int BirthYear,
    string? UiLocale,
    Guid? VoiceEnId,
    Guid? VoiceViId,
    bool AutoVoice);

public sealed record UpdateChildRequest(
    string? Nickname,
    string? AvatarId,
    int BirthYear,
    string? UiLocale,
    Guid? VoiceEnId,
    Guid? VoiceViId,
    bool AutoVoice);

public sealed record ChildResponse(
    Guid Id,
    string Nickname,
    string AvatarId,
    int BirthYear,
    string UiLocale,
    Guid? VoiceEnId,
    Guid? VoiceViId,
    bool AutoVoice,
    bool HasPin,
    int DailyLimitMinutes);

public sealed record SetTimeLimitRequest(int? Minutes)
{
    private static readonly int[] _allowedMinutes = [0, 15, 30, 45, 60];

    public bool IsValid() => Minutes is { } minutes && _allowedMinutes.Contains(minutes);
}

public sealed record SetPinRequest(string[]? Pictures);

public sealed record VerifyPinRequest(string[]? Pictures);

public static class ChildRequestValidator
{
    public const string InvalidNickname = "invalid_nickname";
    public const string InvalidAvatar = "invalid_avatar";
    public const string InvalidBirthYear = "invalid_birth_year";
    public const string InvalidLocale = "invalid_locale";

    private const int MaxNicknameLength = 40;
    private const int MinChildAgeYears = 3;
    private const int MaxChildAgeYears = 14;

    private static readonly Regex _avatarPattern = new(@"^[a-z0-9-]{1,40}$", RegexOptions.CultureInvariant);

    public static IReadOnlyList<string> Validate(CreateChildRequest request, int currentYear) =>
        ValidateFields(request.Nickname, request.AvatarId, request.BirthYear, request.UiLocale, currentYear);

    public static IReadOnlyList<string> Validate(UpdateChildRequest request, int currentYear) =>
        ValidateFields(request.Nickname, request.AvatarId, request.BirthYear, request.UiLocale, currentYear);

    private static List<string> ValidateFields(
        string? nickname,
        string? avatarId,
        int birthYear,
        string? uiLocale,
        int currentYear)
    {
        var errors = new List<string>();

        var trimmedNickname = nickname?.Trim() ?? string.Empty;
        if (trimmedNickname.Length is < 1 or > MaxNicknameLength || trimmedNickname.Any(char.IsControl))
        {
            errors.Add(InvalidNickname);
        }

        if (avatarId is null || !_avatarPattern.IsMatch(avatarId))
        {
            errors.Add(InvalidAvatar);
        }

        if (birthYear < currentYear - MaxChildAgeYears || birthYear > currentYear - MinChildAgeYears)
        {
            errors.Add(InvalidBirthYear);
        }

        if (!SupportedLanguages.Contains(uiLocale))
        {
            errors.Add(InvalidLocale);
        }

        return errors;
    }
}
