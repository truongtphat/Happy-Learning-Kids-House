using System.Text.Json;

namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <param name="Path">Where it is in the lesson, for example <c>activities.2.choices</c>; empty for the lesson as a whole.</param>
public sealed record ContentProblem(string Code, string Path, string Text);

public static class LessonProblems
{
    public const string UnreadableJson = "unreadable_json";
    public const string OddNumber = "odd_number";
    public const string UnknownField = "unknown_field";
    public const string HiddenCharacter = "hidden_character";
    public const string ForeignLetter = "foreign_letter";

    public const string MissingField = "missing_field";
    public const string WrongType = "wrong_type";
    public const string UnknownValue = "unknown_value";
    public const string OutOfRange = "out_of_range";
    public const string WrongLength = "wrong_length";
    public const string WrongCount = "wrong_count";
    public const string ReservedName = "reserved_name";
    public const string DuplicateId = "duplicate_id";
    public const string OneCorrect = "one_correct";
    public const string TwoCorrect = "two_correct";
    public const string OneWrong = "one_wrong";
    public const string DuplicateNumber = "duplicate_number";
    public const string CountMissing = "count_missing";
    public const string UnknownGroup = "unknown_group";
    public const string EmptyGroup = "empty_group";
    public const string UnknownBlank = "unknown_blank";
    public const string BlankOnce = "blank_once";
    public const string TileCount = "tile_count";
    public const string OneLetter = "one_letter";
    public const string NumberRange = "number_range";
    public const string OneNumberBlank = "one_number_blank";
    public const string NoExtraTiles = "no_extra_tiles";
    public const string AnswerKind = "answer_kind";
    public const string NeedsRightAnswer = "needs_right_answer";

    public const string MissingText = "missing_text";
    public const string Markup = "markup";
    public const string Link = "link";
    public const string Contact = "contact";
    public const string WrongSum = "wrong_sum";
    public const string BadFileName = "bad_file_name";
    public const string MissingMedia = "missing_media";
    public const string UnknownGoal = "unknown_goal";

    // Not sure enough to refuse: these are shown to the person who reviews.
    public const string MaybeLink = "maybe_link";
    public const string MaybePhone = "maybe_phone";
    public const string CheckSum = "check_sum";

    private static readonly Dictionary<string, string> _texts = new(StringComparer.Ordinal)
    {
        [UnreadableJson] = "The content is not plain JSON: a field appears twice, or it is nested too deeply.",
        [OddNumber] = "Numbers must be plain whole numbers.",
        [UnknownField] = "This field does not belong here.",
        [HiddenCharacter] = "The text has an invisible or unusual character.",
        [ForeignLetter] = "Only letters and digits of English and Vietnamese are possible.",
        [MissingField] = "This field is missing.",
        [WrongType] = "This has the wrong kind of value.",
        [UnknownValue] = "This value is not possible here.",
        [OutOfRange] = "This number is too small or too large.",
        [WrongLength] = "This text is empty or too long.",
        [WrongCount] = "There are too few or too many entries.",
        [ReservedName] = "This name is reserved.",
        [DuplicateId] = "This id is used twice.",
        [OneCorrect] = "There must be exactly one correct choice.",
        [TwoCorrect] = "There must be at least two correct choices.",
        [OneWrong] = "There must be at least one wrong choice.",
        [DuplicateNumber] = "The same number is there twice.",
        [CountMissing] = "The choices must include the right number.",
        [UnknownGroup] = "This group does not exist.",
        [EmptyGroup] = "Every group needs at least one thing.",
        [UnknownBlank] = "The text has a blank that does not exist.",
        [BlankOnce] = "Each blank must be in the text once.",
        [TileCount] = "There must be 2 to 6 tiles.",
        [OneLetter] = "This must be one letter.",
        [NumberRange] = "This must be a number from 0 to 999.",
        [OneNumberBlank] = "A number question has one blank.",
        [NoExtraTiles] = "A number question has no extra tiles.",
        [AnswerKind] = "There must be either accepted answers or a sample answer.",
        [NeedsRightAnswer] = "At least one question needs a right answer.",
        [MissingText] = "The text is missing in this language.",
        [Markup] = "The text must not contain code such as HTML.",
        [Link] = "The text must not contain a web address.",
        [Contact] = "The text must not contain an email address or a phone number.",
        [WrongSum] = "The answer marked as right does not solve the sum.",
        [BadFileName] = "This is not a possible file name.",
        [MissingMedia] = "This picture or sound is not uploaded.",
        [UnknownGoal] = "At least one learning goal must be one that we know.",
        [MaybeLink] = "This could be a web address or another app.",
        [MaybePhone] = "This could be a phone number.",
        [CheckSum] = "Please check the sum.",
    };

    public static IReadOnlyCollection<string> Codes => _texts.Keys;

    public static ContentProblem Create(string code, string path) => new(code, path, _texts[code]);
}

public sealed class ProblemList
{
    private readonly List<ContentProblem> _found = [];

    public IReadOnlyList<ContentProblem> Found => _found;

    public void Add(string code, string path) => _found.Add(LessonProblems.Create(code, path));

    public void AddRange(IEnumerable<ContentProblem> problems) => _found.AddRange(problems);
}

public static class ContentPath
{
    public static string Join(string parent, string child) => parent.Length == 0 ? child : $"{parent}.{child}";

    public static string Join(string parent, int index) => $"{parent}.{index}";

    /// <summary>The texts of every field with this name.</summary>
    public static IEnumerable<string> ValuesOf(JsonElement value, string field) => value.ValueKind switch
    {
        JsonValueKind.Object => value.EnumerateObject().SelectMany(property => property.Name == field && property.Value.ValueKind == JsonValueKind.String
            ? [property.Value.GetString()!]
            : ValuesOf(property.Value, field)),
        JsonValueKind.Array => value.EnumerateArray().SelectMany(entry => ValuesOf(entry, field)),
        _ => [],
    };

    /// <summary>Every place where exactly this text stands.</summary>
    public static IEnumerable<string> Find(JsonElement value, string text, string path = "") => value.ValueKind switch
    {
        JsonValueKind.Object => value.EnumerateObject().SelectMany(property => Find(property.Value, text, Join(path, property.Name))),
        JsonValueKind.Array => value.EnumerateArray().SelectMany((entry, index) => Find(entry, text, Join(path, index))),
        JsonValueKind.String when value.ValueEquals(text) => [path],
        _ => [],
    };
}
