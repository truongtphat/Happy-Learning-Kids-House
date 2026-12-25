using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <summary>Works out sums in questions, so that a wrong answer is not marked as right.</summary>
internal static partial class SumCheck
{
    private const string Term = @"[0-9]{1,5}(?:\s*[+\-−–×x*:÷]\s*[0-9]{1,5}){0,3}";
    private const string NothingBefore = @"(?<![0-9]|[0-9][.,]|[0-9]\s*[+\-−–×x*:÷=<>]\s*)";
    private const string NothingAfter = @"(?![0-9]|[.,][0-9]|\s*[+\-−–×x*:÷=<>]\s*[0-9])";

    public static void Check(JsonElement activity, string path, ProblemList problems, ProblemList notes)
    {
        switch (activity.GetProperty("type").GetString())
        {
            case "fill-blank":
                CheckBlanks(activity, path, problems);
                break;
            case "tap-choice" or "listen-and-pick" or "multi-choice":
                CheckChoices(activity, path, problems, notes);
                break;
            case "short-answer" when activity.TryGetProperty("accepted", out var accepted):
                foreach (var (language, prompt) in Prompts(activity))
                {
                    var answers = accepted.TryGetProperty(language, out var own) ? own : accepted.GetProperty(SupportedLanguages.Default);
                    CheckPrompt(prompt, answers.EnumerateArray().Select(answer => answer.GetString()!).ToList(), $"{path}.accepted.{language}", problems, notes);
                }

                break;
        }
    }

    private static void CheckBlanks(JsonElement activity, string path, ProblemList problems)
    {
        var blanks = activity.GetProperty("blanks").EnumerateArray().ToList();
        foreach (var (textPath, text) in ActivityRules.VersionsOf(activity.GetProperty("text"), $"{path}.text"))
        {
            var language = textPath[(textPath.LastIndexOf('.') + 1)..];
            var filled = blanks.Aggregate(text, (current, blank) =>
                current.Replace($"{{{blank.GetProperty("id").GetString()}}}", InLanguage(blank.GetProperty("answer"), language), StringComparison.Ordinal));
            if (HasFalseSum(filled))
            {
                problems.Add(LessonProblems.WrongSum, textPath);
            }
        }
    }

    private static void CheckChoices(JsonElement activity, string path, ProblemList problems, ProblemList notes)
    {
        var right = activity.GetProperty("choices").EnumerateArray()
            .Select((choice, index) => (Choice: choice, Path: $"{path}.choices.{index}"))
            .Where(entry => ActivityRules.IsCorrect(entry.Choice))
            .ToList();
        foreach (var (choice, choicePath) in right)
        {
            var label = choice.GetProperty("label");
            // "Which sum is wrong?" is a fair question, so only a person can judge this.
            if (ActivityRules.VersionsOf(label, choicePath).Any(version => HasFalseSum(version.Text)))
            {
                notes.Add(LessonProblems.CheckSum, choicePath);
            }

            if (right.Count == 1)
            {
                foreach (var (language, prompt) in Prompts(activity))
                {
                    CheckPrompt(prompt, [InLanguage(label, language)], choicePath, problems, notes);
                }
            }
        }
    }

    private static void CheckPrompt(string prompt, IReadOnlyList<string> answers, string path, ProblemList problems, ProblemList notes)
    {
        var usable = answers.Select(answer => answer.Trim()).Where(answer => AnswerInSum().IsMatch(answer)).ToList();
        if (usable.Count == 0 || problems.Found.Concat(notes.Found).Any(problem => problem.Path == path))
        {
            return;
        }

        var filled = usable.ConvertAll(answer => Gap().Replace(prompt, $" {answer} "));
        if (Gap().IsMatch(prompt) && filled.TrueForAll(HasFalseSum) && !HasFalseSum(prompt))
        {
            problems.Add(LessonProblems.WrongSum, path);
            return;
        }

        // "How much is 3 + 4?" has no "=", so the reading may be wrong.
        var asked = Sum().Matches(prompt);
        if (!Equation().IsMatch(filled[0])
            && asked.Count == 1
            && Evaluate(asked[0].Value) is { } value
            && usable.TrueForAll(answer => decimal.TryParse(answer, NumberStyles.None, CultureInfo.InvariantCulture, out var number) && number != value))
        {
            notes.Add(LessonProblems.CheckSum, path);
        }
    }

    private static IEnumerable<(string Language, string Text)> Prompts(JsonElement activity) =>
        activity.GetProperty("prompt").EnumerateObject().Select(version => (version.Name, version.Value.GetString()!));

    private static string InLanguage(JsonElement label, string language) =>
        label.ValueKind == JsonValueKind.String
            ? label.GetString()!
            : (label.TryGetProperty(language, out var own) ? own : label.GetProperty(SupportedLanguages.Default)).GetString()!;

    private static bool HasFalseSum(string text) => Equation().Matches(text).Any(match =>
        Evaluate(match.Groups["left"].Value) is { } left
        && Evaluate(match.Groups["right"].Value) is { } right
        && !(match.Groups["sign"].Value switch
        {
            "<" => left < right,
            ">" => left > right,
            _ => left == right,
        }));

    // Times and divided by come first. Null when it cannot be worked out.
    private static decimal? Evaluate(string sum)
    {
        decimal total = 0;
        decimal part = 0;
        var isMinus = false;
        foreach (Match step in Step().Matches(sum))
        {
            var number = decimal.Parse(step.Groups["number"].Value, CultureInfo.InvariantCulture);
            switch (step.Groups["sign"].Value)
            {
                case "×" or "x" or "*":
                    part *= number;
                    break;
                case ":" or "÷":
                    if (number == 0)
                    {
                        return null;
                    }

                    part /= number;
                    break;
                case var sign:
                    total += isMinus ? -part : part;
                    part = number;
                    isMinus = sign is "-" or "−" or "–";
                    break;
            }
        }

        return total + (isMinus ? -part : part);
    }

    [GeneratedRegex(NothingBefore + "(?<left>" + Term + @")\s*(?<sign>[=<>])\s*(?<right>" + Term + ")" + NothingAfter)]
    private static partial Regex Equation();

    [GeneratedRegex(NothingBefore + @"[0-9]{1,5}(?:(?:\s*[+\-−–×x*÷]\s*|\s+:\s+)[0-9]{1,5}){1,3}" + NothingAfter)]
    private static partial Regex Sum();

    [GeneratedRegex(@"(?<sign>[+\-−–×x*:÷])?\s*(?<number>[0-9]+)")]
    private static partial Regex Step();

    [GeneratedRegex(@"\?|…|\.{3}|_+|□")]
    private static partial Regex Gap();

    [GeneratedRegex(@"\A([0-9]{1,5}|[=<>])\z")]
    private static partial Regex AnswerInSum();
}
