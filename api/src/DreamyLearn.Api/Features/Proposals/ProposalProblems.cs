using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Scenes;

namespace DreamyLearn.Api.Features.Proposals;

/// <summary>Collects problems. The codes of the rules for scenes, pictures and levels get their words here, for the AI tool.</summary>
public sealed class ProposalProblems
{
    public const string InvalidContent = "invalid_content";
    public const string InvalidField = "invalid_field";
    public const string InvalidText = "invalid_text";
    public const string NewOrOrder = "new_or_order";
    public const string UnknownIsland = "unknown_island";
    public const string UnknownScene = "unknown_scene";

    private static readonly Dictionary<string, string> _texts = new(StringComparer.Ordinal)
    {
        [InvalidContent] = "The content must be a JSON object of at most 64 KB.",
        [InvalidField] = "This field is missing, unknown, there twice, or has the wrong kind of value.",
        [InvalidText] = "This text is empty, too long, or has invisible characters.",
        [NewOrOrder] = "Give either a title for a new level, or a new order.",
        [UnknownIsland] = "This island does not exist.",
        [LevelProblemCodes.Of(LevelProblem.OrderMismatch)] = "The order must name every level of the island once.",
        [LevelProblemCodes.Of(LevelProblem.LevelHasLessons)] = "A level that has lessons keeps its place. Only levels without lessons can move.",
        [UnknownScene] = "This scene does not exist.",
        [SceneContentRules.InvalidScene] = "The scene has a choice, a place, an id or a file name that is not possible. The guide lists what is.",
        [SceneContentRules.MissingPicture] = "The scene needs a background.",
        [SceneContentRules.SceneTooLarge] = "The pictures of a scene may have 200 KB together.",
        [ArtCornerRules.MissingName] = "The name is missing in one language.",
        [ArtCornerRules.NameTooLong] = "A name has at most 40 characters.",
        [ArtCornerRules.InvalidTheme] = "This theme does not exist.",
        [ArtCornerRules.NoVisibleBox] = "At least one box with crayons must be shown.",
        [ArtCornerRules.InvalidBoxId] = "Every box needs its own id of at most 64 characters.",
        [ArtCornerRules.TooManyBoxes] = "There are at most 6 boxes.",
        [ArtCornerRules.TooManyColors] = "A box has at most 12 crayons.",
        [ArtCornerRules.InvalidColor] = "A color is written like #a1b2c3, with small letters.",
        [ArtCornerRules.InvalidSizes] = "Give 2 to 6 sizes from 6 to 180, the smallest first.",
        [ArtCornerRules.PictureTooLarge] = "A coloring picture has at most 100 KB.",
        [ArtCornerRules.UnsupportedPicture] = "A coloring picture is a PNG or WebP file.",
        [LessonRequestValidator.InvalidTitle] = "The title is missing in one language, longer than 80 characters, or has characters that are not possible.",
        [LessonRequestValidator.InvalidLanguage] = "The app does not have this language.",
    };

    private readonly List<ContentProblem> _found = [];

    public IReadOnlyList<ContentProblem> Found => _found;

    public void Add(string code, string path) =>
        _found.Add(_texts.TryGetValue(code, out var text) ? new ContentProblem(code, path, text) : LessonProblems.Create(code, path));

    public void AddRange(IEnumerable<string> codes, string path)
    {
        foreach (var code in codes)
        {
            Add(code, path);
        }
    }

    /// <summary>For a name or title that children or parents will read.</summary>
    public void CheckText(string text, string path)
    {
        if (LessonContentRules.FindNameProblem(text) is { } code)
        {
            Add(code, path);
        }
    }

    public void CheckId(string id, string path)
    {
        if (LessonContentRules.FindIdProblem(id) is { } code)
        {
            Add(code, path);
        }
    }
}
