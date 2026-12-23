namespace DreamyLearn.Api.Features.Auth;

public sealed class AuthOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "dreamylearn-api";
    public string Audience { get; set; } = "dreamylearn-app";
    public string SigningKey { get; set; } = string.Empty;
    public int AccessTokenMinutes { get; set; } = 15;
    public int RefreshTokenDays { get; set; } = 30;

    // Two tabs of one person may refresh together: a second use this soon is refused, but does not end the session.
    public int RefreshReuseGraceSeconds { get; set; } = 10;
    public TimeSpan RefreshReuseGrace => TimeSpan.FromSeconds(RefreshReuseGraceSeconds);
}
