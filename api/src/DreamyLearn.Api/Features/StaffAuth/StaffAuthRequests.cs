using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Auth;

namespace DreamyLearn.Api.Features.StaffAuth;

public sealed record StaffLoginRequest(string? Email, string? Password);

public sealed record StaffMeResponse(Guid Id, string Role);

public static class StaffAuthRequestValidator
{
    public const string InvalidEmail = "invalid_email";
    public const string MissingCredentials = "missing_credentials";

    private const int MaxEmailLength = 320;

    private static readonly Regex _emailPattern = new(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.CultureInvariant);

    public static bool IsValidEmail(string normalizedEmail) =>
        normalizedEmail.Length <= MaxEmailLength && _emailPattern.IsMatch(normalizedEmail);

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
