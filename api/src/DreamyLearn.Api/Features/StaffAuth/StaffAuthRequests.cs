using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Auth;

namespace DreamyLearn.Api.Features.StaffAuth;

public sealed record StaffLoginRequest(string? Email, string? Password);

// Either the session, or a ticket and what comes next: "code" or "setup".
public sealed record StaffLoginResponse(string? AccessToken, int? ExpiresInSeconds, string? Ticket, string? Next);

// The check word is only there while the request waits: the person tells it to the admin outside the app.
public sealed record StaffMeResponse(
    Guid Id,
    string? Name,
    string? Email,
    string Role,
    string? AccessState,
    IReadOnlyList<string> Areas,
    string? Note,
    string? CheckWord);

public static class StaffAuthRequestValidator
{
    public const string InvalidEmail = "invalid_email";
    public const string MissingCredentials = "missing_credentials";

    private const int MaxEmailLength = 320;

    private static readonly Regex _emailPattern = new(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.CultureInvariant);

    public static bool IsValidEmail(string normalizedEmail) =>
        normalizedEmail.Length <= MaxEmailLength && !normalizedEmail.Any(char.IsControl) && _emailPattern.IsMatch(normalizedEmail);

    public static IReadOnlyList<string> ValidateLogin(StaffLoginRequest request)
    {
        var email = AuthRequestValidator.NormalizeEmail(request.Email);
        if (email.Length == 0 || string.IsNullOrEmpty(request.Password))
        {
            return [MissingCredentials];
        }

        return IsValidEmail(email) ? [] : [InvalidEmail];
    }
}
