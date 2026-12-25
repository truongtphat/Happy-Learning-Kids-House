namespace DreamyLearn.Api.Features.Hardening;

public sealed class CorsOptions
{
    public const string SectionName = "Cors";

    public string[] AllowedOrigins { get; set; } = [];
}

public static class CorsSettings
{
    public const string PolicyName = "kids-app";

    private const string DevelopmentDefaultOrigin = "http://localhost:5173";

    public static IReadOnlyList<string> ResolveOrigins(IEnumerable<string>? configuredOrigins, bool isDevelopment)
    {
        var origins = configuredOrigins?.ToList() ?? [];
        if (origins.Count == 0)
        {
            return isDevelopment ? [DevelopmentDefaultOrigin] : [];
        }

        return origins.Select(origin => ParseOrigin(origin, isDevelopment)).ToList();
    }

    public static IServiceCollection AddKidsCors(this IServiceCollection services, IReadOnlyList<string> origins) =>
        services.AddCors(options => options.AddPolicy(PolicyName, policy => policy
            .WithOrigins(origins.ToArray())
            .WithMethods("GET", "POST", "PUT", "PATCH", "DELETE")
            .WithHeaders("Content-Type", "Authorization")
            .AllowCredentials()
            .SetPreflightMaxAge(TimeSpan.FromMinutes(10))));

    private static string ParseOrigin(string origin, bool isDevelopment)
    {
        if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri) || uri.PathAndQuery != "/" || uri.UserInfo.Length > 0)
        {
            throw new InvalidOperationException($"Cors:AllowedOrigins contains an invalid origin: '{origin}'.");
        }

        var isHttpsOrigin = uri.Scheme == Uri.UriSchemeHttps;
        var isDevelopmentLocalhost = isDevelopment && uri.Scheme == Uri.UriSchemeHttp && uri.Host == "localhost";
        if (!isHttpsOrigin && !isDevelopmentLocalhost)
        {
            throw new InvalidOperationException($"Cors:AllowedOrigins must use https (or http://localhost in Development): '{origin}'.");
        }

        return uri.GetLeftPart(UriPartial.Authority);
    }
}
