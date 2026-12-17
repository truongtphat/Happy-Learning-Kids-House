using System.Text.RegularExpressions;

namespace DreamyLearn.Api.Features.Packs;

// Storage keys are built only from these flat names, so a pack can never point outside its folder.
public static partial class PackFileNames
{
    [GeneratedRegex(@"^[a-z0-9][a-z0-9._-]*\z")]
    private static partial Regex FlatNamePattern();

    public static bool IsValid(string? name) => name is not null && FlatNamePattern().IsMatch(name);
}
