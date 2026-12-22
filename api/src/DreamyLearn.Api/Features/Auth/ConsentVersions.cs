namespace DreamyLearn.Api.Features.Auth;

// The versions of the sign-up consent text a parent can accept. The kids app sends the one it showed.
// Changing the text means a new version here and in the kids app (consent-version.ts).
public static class ConsentVersions
{
    public const string Current = "2026-12-22";

    private static readonly HashSet<string> _accepted = [Current];

    public static bool IsAccepted(string? version) => version is not null && _accepted.Contains(version);
}
