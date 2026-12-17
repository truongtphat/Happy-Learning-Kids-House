namespace DreamyLearn.Api.Features.Auth;

public sealed class AuthOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "dreamylearn-api";
    public string Audience { get; set; } = "dreamylearn-app";
    public string SigningKey { get; set; } = string.Empty;
    public int AccessTokenMinutes { get; set; } = 15;
    public int RefreshTokenDays { get; set; } = 30;
}
