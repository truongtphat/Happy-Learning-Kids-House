using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <summary>Rules between the fields of a question. Only for content whose fields are all right.</summary>
internal static partial class ActivityRules
{
    public const string Placeholder = "…";

    private const int MinTiles = 2;
    private const int MaxTiles = 6;

    public static void Check(JsonElement lesson, ProblemList problems)
    {
        var activities = lesson.GetProperty("activities");
        CheckIds(activities, "activities", problems);
        var index = 0;
        foreach (var activity in activities.EnumerateArray())
        {
            CheckActivity(activity, ContentPath.Join("activities", index++), problems);
        }

        // Own words do not count, so such a lesson would have no stars to earn.
        if (activities.EnumerateArray().All(IsOwnWords))
        {
            problems.Add(LessonProblems.NeedsRightAnswer, "activities");
        }
    }

    public static IEnumerable<(string Path, string Text)> VersionsOf(JsonElement label, string path) =>
        label.ValueKind == JsonValueKind.String
            ? [(path, label.GetString()!)]
            : label.EnumerateObject().Select(version => (ContentPath.Join(path, version.Name), version.Value.GetString()!));

    public static bool IsCorrect(JsonElement choice) =>
        choice.TryGetProperty("correct", out var correct) && correct.ValueKind == JsonValueKind.True;

    private static bool IsOwnWords(JsonElement activity) =>
        TypeOf(activity) == "short-answer" && !activity.TryGetProperty("accepted", out _);

    private static string TypeOf(JsonElement activity) => activity.GetProperty("type").GetString()!;

    private static void CheckActivity(JsonElement activity, string path, ProblemList problems)
    {
        switch (TypeOf(activity))
        {
            case "listen-and-pick" or "tap-choice":
                CheckChoices(activity, path, problems, (right, _) => right == 1 ? null : LessonProblems.OneCorrect);
                break;
            case "multi-choice":
                CheckChoices(activity, path, problems, (right, all) =>
                    right < 2 ? LessonProblems.TwoCorrect : right == all ? LessonProblems.OneWrong : null);
                break;
            case "drag-match":
                CheckIds(activity.GetProperty("pairs"), ContentPath.Join(path, "pairs"), problems);
                break;
            case "sequence":
                CheckIds(activity.GetProperty("items"), ContentPath.Join(path, "items"), problems);
                break;
            case "count-objects":
                CheckCount(activity, ContentPath.Join(path, "choices"), problems);
                break;
            case "sort-groups":
                CheckGroups(activity, path, problems);
                break;
            case "short-answer":
                if (activity.TryGetProperty("accepted", out _) == activity.TryGetProperty("sample", out _))
                {
                    problems.Add(LessonProblems.AnswerKind, ContentPath.Join(path, "accepted"));
                }

                break;
            case "fill-blank":
                CheckBlanks(activity, path, problems);
                break;
        }
    }

    private static void CheckIds(JsonElement entries, string path, ProblemList problems)
    {
        var seen = new HashSet<string>(StringComparer.Ordinal);
        var index = 0;
        foreach (var entry in entries.EnumerateArray())
        {
            if (!seen.Add(entry.GetProperty("id").GetString()!))
            {
                problems.Add(LessonProblems.DuplicateId, ContentPath.Join(ContentPath.Join(path, index), "id"));
            }

            index++;
        }
    }

    private static void CheckChoices(JsonElement activity, string path, ProblemList problems, Func<int, int, string?> judge)
    {
        var choices = activity.GetProperty("choices");
        var choicesPath = ContentPath.Join(path, "choices");
        if (judge(choices.EnumerateArray().Count(IsCorrect), choices.GetArrayLength()) is { } code)
        {
            problems.Add(code, choicesPath);
        }

        CheckIds(choices, choicesPath, problems);
    }

    private static void CheckCount(JsonElement activity, string path, ProblemList problems)
    {
        var choices = activity.GetProperty("choices").EnumerateArray().Select(choice => choice.GetInt32()).ToList();
        if (choices.Distinct().Count() != choices.Count)
        {
            problems.Add(LessonProblems.DuplicateNumber, path);
        }

        if (!choices.Contains(activity.GetProperty("count").GetInt32()))
        {
            problems.Add(LessonProblems.CountMissing, path);
        }
    }

    private static void CheckGroups(JsonElement activity, string path, ProblemList problems)
    {
        var groups = activity.GetProperty("groups");
        var items = activity.GetProperty("items");
        var groupsPath = ContentPath.Join(path, "groups");
        var itemsPath = ContentPath.Join(path, "items");
        CheckIds(groups, groupsPath, problems);
        CheckIds(items, itemsPath, problems);

        var known = groups.EnumerateArray().Select(group => group.GetProperty("id").GetString()!).ToHashSet(StringComparer.Ordinal);
        var used = items.EnumerateArray().Select(item => item.GetProperty("group").GetString()!).ToList();
        for (var index = 0; index < used.Count; index++)
        {
            if (!known.Contains(used[index]))
            {
                problems.Add(LessonProblems.UnknownGroup, ContentPath.Join(ContentPath.Join(itemsPath, index), "group"));
            }
        }

        if (known.Except(used, StringComparer.Ordinal).Any())
        {
            problems.Add(LessonProblems.EmptyGroup, groupsPath);
        }
    }

    private static void CheckBlanks(JsonElement activity, string path, ProblemList problems)
    {
        var blanks = activity.GetProperty("blanks");
        var blanksPath = ContentPath.Join(path, "blanks");
        CheckIds(blanks, blanksPath, problems);
        CheckBlankText(activity, path, problems);

        var answers = blanks.EnumerateArray()
            .SelectMany((blank, index) => VersionsOf(blank.GetProperty("answer"), $"{blanksPath}.{index}.answer"))
            .ToList();
        var extraPath = ContentPath.Join(path, "extra");
        var extra = activity.TryGetProperty("extra", out var tiles) ? tiles.EnumerateArray().ToList() : [];
        var input = activity.GetProperty("input").GetString();
        if (input == "number")
        {
            if (blanks.GetArrayLength() > 1)
            {
                problems.Add(LessonProblems.OneNumberBlank, blanksPath);
            }

            if (extra.Count > 0)
            {
                problems.Add(LessonProblems.NoExtraTiles, extraPath);
            }

            CheckEach(answers, SmallNumber(), LessonProblems.NumberRange, problems);
            return;
        }

        if (blanks.GetArrayLength() + extra.Count is < MinTiles or > MaxTiles)
        {
            problems.Add(LessonProblems.TileCount, extraPath);
        }

        if (input == "letters")
        {
            var extraTexts = extra.SelectMany((tile, index) => VersionsOf(tile, ContentPath.Join(extraPath, index)));
            CheckEach(answers.Concat(extraTexts), Letter(), LessonProblems.OneLetter, problems);
        }
    }

    // Every blank is in the text once, in each language; the order may differ.
    private static void CheckBlankText(JsonElement activity, string path, ProblemList problems)
    {
        var known = activity.GetProperty("blanks").EnumerateArray().Select(blank => blank.GetProperty("id").GetString()!).ToList();
        foreach (var (textPath, text) in VersionsOf(activity.GetProperty("text"), ContentPath.Join(path, "text")))
        {
            if (text == Placeholder)
            {
                continue;
            }

            var inText = Blank().Matches(text).Select(match => match.Groups[1].Value).ToList();
            if (inText.Except(known, StringComparer.Ordinal).Any())
            {
                problems.Add(LessonProblems.UnknownBlank, textPath);
            }

            if (known.Any(id => inText.Count(each => each == id) != 1))
            {
                problems.Add(LessonProblems.BlankOnce, textPath);
            }
        }
    }

    private static void CheckEach(IEnumerable<(string Path, string Text)> texts, Regex pattern, string code, ProblemList problems)
    {
        // A letter with its marks can be written as two characters.
        foreach (var (path, _) in texts.Where(text => text.Text != Placeholder && !pattern.IsMatch(text.Text.Normalize(NormalizationForm.FormC))))
        {
            problems.Add(code, path);
        }
    }

    [GeneratedRegex(@"\{([^{}]*)\}")]
    internal static partial Regex Blank();

    [GeneratedRegex(@"\A[0-9]{1,3}\z")]
    private static partial Regex SmallNumber();

    [GeneratedRegex(@"\A\p{L}\z")]
    private static partial Regex Letter();
}
