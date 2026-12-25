using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Features.Auth;

public sealed record RegisterRequest(string? Email, string? Password, string? UiLocale, bool Consent, string? ConsentVersion);

public sealed record LoginRequest(string? Email, string? Password);

public sealed record AuthResponse(string AccessToken, int ExpiresInSeconds);

public static class AuthRequestValidator
{
    public const string InvalidEmail = "invalid_email";
    public const string WeakPassword = "weak_password";
    public const string InvalidLocale = "invalid_locale";
    public const string ConsentRequired = "consent_required";
    public const string ConsentOutdated = "consent_outdated";
    public const string MissingCredentials = "missing_credentials";

    private const int MaxEmailLength = 320;
    private const int MinPasswordLength = 10;
    private const int MaxPasswordLength = 128;

    private static readonly Regex _emailPattern = new(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.CultureInvariant);

    public static string NormalizeEmail(string? email) => (email ?? string.Empty).Trim().ToLowerInvariant();

    public static bool IsValidPassword(string? password) =>
        password?.Length is >= MinPasswordLength and <= MaxPasswordLength;

    public static IReadOnlyList<string> ValidateRegistration(RegisterRequest request)
    {
        var errors = new List<string>();
        var email = NormalizeEmail(request.Email);
        if (email.Length > MaxEmailLength || !_emailPattern.IsMatch(email))
        {
            errors.Add(InvalidEmail);
        }

        if (!IsValidPassword(request.Password))
        {
            errors.Add(WeakPassword);
        }

        if (!SupportedLanguages.Contains(request.UiLocale))
        {
            errors.Add(InvalidLocale);
        }

        if (!request.Consent)
        {
            errors.Add(ConsentRequired);
        }
        else if (!ConsentVersions.IsAccepted(request.ConsentVersion))
        {
            errors.Add(ConsentOutdated);
        }

        return errors;
    }

    public static IReadOnlyList<string> ValidateLogin(LoginRequest request)
    {
        var hasCredentials = !string.IsNullOrWhiteSpace(request.Email) && !string.IsNullOrEmpty(request.Password);
        return hasCredentials ? [] : [MissingCredentials];
    }
}
