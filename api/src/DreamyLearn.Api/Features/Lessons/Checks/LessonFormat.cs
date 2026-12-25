using System.Text.Json;
using DreamyLearn.Api.Features.Languages;
using static DreamyLearn.Api.Features.Lessons.Checks.ContentRules;

namespace DreamyLearn.Api.Features.Lessons.Checks;

// The same rules as lessonPackSchema in packages/lesson-schema. Both sides are tested with its examples in src/testing/lessons.
public static class LessonFormat
{
    private static readonly string[] _islands = ["language", "math", "science", "logic", "stories"];
    internal static IReadOnlyList<string> Frameworks { get; } = ["cambridge-yle", "vn-gdpt-2018"];
    internal static IReadOnlyList<string> Poses { get; } = ["think", "listen", "look", "count", "carry", "arrange", "point"];
    private static readonly string[] _blankInputs = ["words", "letters", "number"];

    private static readonly ContentRule _localized = PerLanguage(Text());
    private static readonly ContentRule _label = EitherTextOr(Text(), _localized);
    private static readonly ContentRule _audio = Shape(
        SupportedLanguages.All.Select(language => new ContentField(language, MapOf(Text()), IsOptional: true)).ToList());

    private static readonly ContentField[] _itemFields =
    [
        new("label", _label),
        new("hideLabel", Flag, IsOptional: true),
        new("image", Text(), IsOptional: true),
        new("symbol", Text(LessonLimits.SymbolLength), IsOptional: true),
    ];

    private static readonly ContentRule _item = Shape(_itemFields);
    private static readonly ContentRule _choice = Shape([.. _itemFields, new("id", Text()), new("correct", Flag, IsOptional: true)]);
    private static readonly ContentRule _acceptedList = ListOf(Text(LessonLimits.AnswerLength, trims: true), LessonLimits.AcceptedAnswers);

    private static readonly Dictionary<string, ContentRule> _activityByType = new(StringComparer.Ordinal)
    {
        ["listen-and-pick"] = Activity(
            new("targetAudio", _audio), new("targetCaption", _localized), new("choices", ListOf(_choice, LessonLimits.Choices))),
        ["tap-choice"] = Activity(new ContentField("choices", ListOf(_choice, LessonLimits.Choices))),
        ["multi-choice"] = Activity(new ContentField("choices", ListOf(_choice, LessonLimits.ManyChoices))),
        ["drag-match"] = Activity(
            new ContentField("pairs", ListOf(Shape(new("id", Text()), new("item", _item), new("target", _item)), LessonLimits.Pairs))),
        ["count-objects"] = Activity(
            new("object", _item), new("count", Whole(LessonLimits.Count)), new("choices", ListOf(Whole(LessonLimits.CountChoices), LessonLimits.Choices))),
        ["sequence"] = Activity(new ContentField("items", ListOf(Shape([.. _itemFields, new("id", Text())]), LessonLimits.SequenceItems))),
        ["sort-groups"] = Activity(
            new("groups", ListOf(Shape(new("id", Text()), new("label", _label)), LessonLimits.Groups)),
            new("items", ListOf(Shape([.. _itemFields, new("id", Text()), new("group", Text())]), LessonLimits.GroupItems))),
        ["fill-blank"] = Activity(
            new("input", OneOf(_blankInputs)),
            new("image", Text(), IsOptional: true),
            new("text", _label),
            new("blanks", ListOf(Shape(new("id", BlankId), new("answer", _label)), LessonLimits.Blanks)),
            new("extra", ListOf(_label), IsOptional: true)),
        ["short-answer"] = Activity(
            new("image", Text(), IsOptional: true),
            new("accepted", PerLanguage(_acceptedList), IsOptional: true),
            new("sample", PerLanguage(Text(LessonLimits.SampleLength)), IsOptional: true)),
    };

    private static readonly ContentRule _lesson = Shape(
        new("schemaVersion", Whole(1, 1)),
        new("lessonId", LessonId),
        new("island", OneOf(_islands)),
        new("level", Whole(1)),
        new("contentLanguage", OneOf(SupportedLanguages.All), IsOptional: true),
        new("objective", _localized),
        new("estimatedMinutes", Whole(LessonLimits.Minutes)),
        new("curriculum", ListOf(Shape(
            new("framework", OneOf(Frameworks)),
            new("level", AnyText, IsOptional: true),
            new("subject", AnyText, IsOptional: true),
            new("grade", Whole(1, 5), IsOptional: true),
            new("code", Text())))),
        new("activities", ListOf(ActivityOfItsType, min: 1)),
        new("rewards", Shape(new("stars", Whole(LessonLimits.Stars)), new("xp", Whole(0)))));

    public static IReadOnlyCollection<string> Types => _activityByType.Keys;

    public static IReadOnlyList<ContentProblem> Check(JsonElement lesson)
    {
        var problems = new ProblemList();
        _lesson(lesson, string.Empty, problems);
        // Rules between fields need the fields to be there.
        if (problems.Found.Count == 0)
        {
            ActivityRules.Check(lesson, problems);
        }

        return problems.Found;
    }

    private static ContentRule PerLanguage(ContentRule rule) =>
        Shape(SupportedLanguages.All.Select(language => new ContentField(language, rule, IsOptional: language != SupportedLanguages.Default)).ToList());

    private static ContentRule Activity(params ContentField[] own) => Shape(
    [
        new("id", Text()),
        new("type", Text()),
        new("prompt", _localized),
        new("promptAudio", _audio, IsOptional: true),
        new("hint", _localized, IsOptional: true),
        new("feedback", Shape(new("correct", _localized), new("retry", _localized))),
        new("thinkingPose", OneOf(Poses), IsOptional: true),
        .. own,
    ]);

    private static void ActivityOfItsType(JsonElement value, string path, ProblemList problems)
    {
        if (value.ValueKind != JsonValueKind.Object)
        {
            problems.Add(LessonProblems.WrongType, path);
        }
        else if (value.TryGetProperty("type", out var type)
            && type.ValueKind == JsonValueKind.String
            && _activityByType.TryGetValue(type.GetString()!, out var rule))
        {
            rule(value, path, problems);
        }
        else
        {
            problems.Add(LessonProblems.UnknownValue, ContentPath.Join(path, "type"));
        }
    }

    private static void AnyText(JsonElement value, string path, ProblemList problems)
    {
        if (value.ValueKind != JsonValueKind.String)
        {
            problems.Add(LessonProblems.WrongType, path);
        }
    }

    private static void LessonId(JsonElement value, string path, ProblemList problems)
    {
        Text()(value, path, problems);
        if (value.ValueKind == JsonValueKind.String && LessonSlugMaker.IsReserved(value.GetString()!))
        {
            problems.Add(LessonProblems.ReservedName, path);
        }
    }

    private static void BlankId(JsonElement value, string path, ProblemList problems)
    {
        if (value.ValueKind != JsonValueKind.String)
        {
            problems.Add(LessonProblems.WrongType, path);
        }
        else if (value.GetString() is not { Length: > 0 } id || !id.All(letter => char.IsAsciiLetterLower(letter) || char.IsAsciiDigit(letter)))
        {
            problems.Add(LessonProblems.UnknownValue, path);
        }
    }
}
