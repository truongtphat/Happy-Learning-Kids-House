namespace DreamyLearn.Api.Features.Hardening;

public static class SecurityHeaders
{
    public const string ContentSecurityPolicy = "Content-Security-Policy";
    public const string CacheControl = "Cache-Control";
    private const string OpenApiPathPrefix = "/openapi";

    public static IReadOnlyDictionary<string, string> Build(bool isDevelopment)
    {
        var headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["X-Content-Type-Options"] = "nosniff",
            ["Referrer-Policy"] = "no-referrer",
            [ContentSecurityPolicy] = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
            ["Cross-Origin-Resource-Policy"] = "same-site",
        };

        if (!isDevelopment)
        {
            headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
        }

        return headers;
    }

    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app, bool isDevelopment)
    {
        var headers = Build(isDevelopment);

        return app.Use(async (context, next) =>
        {
            context.Response.OnStarting(() =>
            {
                var isOpenApiPage = context.Request.Path.StartsWithSegments(OpenApiPathPrefix);
                foreach (var (name, value) in headers)
                {
                    if (name == ContentSecurityPolicy && isOpenApiPage)
                    {
                        continue;
                    }

                    if (!context.Response.Headers.ContainsKey(name))
                    {
                        context.Response.Headers[name] = value;
                    }
                }

                if (!context.Response.Headers.ContainsKey(CacheControl))
                {
                    context.Response.Headers[CacheControl] = "no-store";
                }

                return Task.CompletedTask;
            });

            await next(context);
        });
    }
}
