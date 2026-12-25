using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Guides;

/// <summary>The guides once more as files, for AI tools in which the person chooses what to attach.</summary>
public static class GuideResources
{
    public static IReadOnlyList<McpServerResource> All { get; } = GuideLibrary.All
        .Select(guide => McpServerResource.Create(() => guide.Text, new McpServerResourceCreateOptions
        {
            UriTemplate = $"guide://dreamylearn/{guide.Name}",
            Name = guide.Name,
            Title = guide.About,
            MimeType = "text/markdown",
        }))
        .ToList();
}
