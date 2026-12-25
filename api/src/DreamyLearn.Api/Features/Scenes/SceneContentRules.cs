using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Catalog;

namespace DreamyLearn.Api.Features.Scenes;

// The same limits as packages/lesson-schema/src/scene.ts. Both sides are tested with packages/lesson-schema/src/testing/scenes.
public static partial class SceneContentRules
{
    public const string InvalidScene = "invalid_scene";
    public const string MissingName = "missing_name";
    public const string NameTooLong = "name_too_long";
    public const string MissingPicture = "missing_picture";
    public const string SceneTooLarge = "scene_too_large";
    public const string TooManyScenes = "too_many_scenes";

    public const int MaxScenes = 200;
    public const int MaxPictureBytes = 200 * 1024;
    public const int MaxContentBytes = 16 * 1024;

    private const int SchemaVersion = 1;
    internal const int MaxNameLength = 40;
    public const int MaxFriends = 6;
    private const int MaxFriendIdLength = 40;
    internal const int LowestPlace = -10;
    internal const int HighestPlace = 110;
    internal const int SmallestWidth = 2;
    internal const int LargestWidth = 40;

    public static IReadOnlyList<string> HeadItems { get; } =
    [
        "none", "leaf-crown", "diving-mask", "astronaut-visor", "flower-wreath",
        "straw-hat", "explorer-hat", "glasses", "party-hat",
    ];
    public static IReadOnlyList<string> ScarfColors { get; } = ["mustard", "coral", "teal", "lilac", "cream"];
    public static IReadOnlyList<string> BackpackColors { get; } = ["blue", "green", "rose", "plum", "sand"];
    public static IReadOnlyList<string> Moves { get; } = ["none", "hop", "swim", "crawl"];
    public static IReadOnlyList<string> CheerKinds { get; } = ["none", "petals", "bubbles", "stars", "leaves"];

    public static SceneContent Blank { get; } =
        new(SchemaVersion, new SceneOutfit("none", "mustard", "green"), [], new SceneCheer("none"));

    // Null when it may not be saved. Unknown fields are dropped, so nothing unchecked is stored or published.
    public static SceneContent? Read(JsonElement content)
    {
        if (content.ValueKind != JsonValueKind.Object || Encoding.UTF8.GetByteCount(content.GetRawText()) > MaxContentBytes)
        {
            return null;
        }

        try
        {
            var scene = SceneJson.ReadStrict<SceneContent>(content);
            return IsValid(scene) ? scene : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    public static string? CheckNewName(LocalizedTextResponse name) => IsTooLong(name)
        ? NameTooLong
        : HasBothNames(name) ? null : MissingName;

    // An unfinished draft may still wait for its names.
    public static string? CheckDraftName(LocalizedTextResponse name) => IsTooLong(name) ? NameTooLong : null;

    public static List<string> CheckBeforePublishing(SceneContent scene, LocalizedTextResponse name)
    {
        var errors = new List<string>();
        if (!HasBothNames(name))
        {
            errors.Add(MissingName);
        }

        if (scene.Background is null)
        {
            errors.Add(MissingPicture);
        }

        return errors;
    }

    // Every picture a scene needs, each once.
    public static IReadOnlyList<string> Pictures(SceneContent scene) => scene.Friends
        .Select(friend => friend.Image)
        .Prepend(scene.Background)
        .Append(scene.Cheer.Crossing)
        .OfType<string>()
        .Distinct(StringComparer.Ordinal)
        .ToList();

    private static bool IsValid(SceneContent scene) =>
        scene.SchemaVersion == SchemaVersion
        && (scene.Background is null || IsPicture(scene.Background))
        && HeadItems.Contains(scene.Outfit.Head)
        && ScarfColors.Contains(scene.Outfit.Scarf)
        && BackpackColors.Contains(scene.Outfit.Backpack)
        && CheerKinds.Contains(scene.Cheer.Kind)
        && (scene.Cheer.Crossing is null || IsPicture(scene.Cheer.Crossing))
        && scene.Friends.Count <= MaxFriends
        && scene.Friends.All(IsValid)
        && scene.Friends.DistinctBy(friend => friend.Id, StringComparer.Ordinal).Count() == scene.Friends.Count;

    // A list may still hold null: the reader checks only the fields themselves.
    private static bool IsValid(SceneFriend? friend) =>
        friend is { Id.Length: > 0 and <= MaxFriendIdLength, Turn: >= -180 and <= 180 }
        && IsPicture(friend.Image)
        && IsValid(friend.Place)
        && (friend.PhonePlace is null || IsValid(friend.PhonePlace))
        && Moves.Contains(friend.Move);

    private static bool IsValid(ScenePlace place) =>
        place is { X: >= LowestPlace and <= HighestPlace, Bottom: >= LowestPlace and <= HighestPlace, Width: >= SmallestWidth and <= LargestWidth };

    private static bool IsPicture(string name) => PictureName().IsMatch(name);

    private static bool HasBothNames(LocalizedTextResponse name) => name.En.Length > 0 && name.Vi.Length > 0;

    private static bool IsTooLong(LocalizedTextResponse name) => name.En.Length > MaxNameLength || name.Vi.Length > MaxNameLength;

    [GeneratedRegex(@"\A[A-Za-z0-9][A-Za-z0-9._-]*\.webp\z")]
    private static partial Regex PictureName();
}
