using System.Reflection;
using System.Text.RegularExpressions;

namespace DreamyLearn.Api.Features.Mcp.Guides;

/// <param name="About">Its first line: what an AI tool sees before it chooses.</param>
public sealed record Guide(string Name, string About, string Text);

/// <summary>The texts that explain AI tools how to make good content. Built into the program, so they always fit the rules of this version.</summary>
public static partial class GuideLibrary
{
    private const string Folder = "guides/";
    private const string Ending = ".md";

    public static IReadOnlyList<Guide> All { get; } = ReadAll();

    public static Guide? Find(string name) => All.FirstOrDefault(guide => guide.Name == name);

    private static List<Guide> ReadAll()
    {
        var program = Assembly.GetExecutingAssembly();
        return program.GetManifestResourceNames()
            .Where(resource => resource.StartsWith(Folder, StringComparison.Ordinal))
            .Order(StringComparer.Ordinal)
            .Select(resource =>
            {
                using var reader = new StreamReader(program.GetManifestResourceStream(resource)!);
                var text = Fact().Replace(reader.ReadToEnd(), match => GuideFacts.All[match.Groups[1].Value]);
                return new Guide(resource[Folder.Length..^Ending.Length], text[..text.IndexOf('\n', StringComparison.Ordinal)].Trim('#', ' ', '\r'), text);
            })
            .ToList();
    }

    [GeneratedRegex(@"\{\{([A-Za-z.]+)\}\}")]
    internal static partial Regex Fact();
}
