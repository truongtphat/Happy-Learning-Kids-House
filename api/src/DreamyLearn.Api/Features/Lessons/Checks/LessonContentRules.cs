using System.Text.Json;
using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Packs;

namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <param name="Problems">Must be solved before review.</param>
/// <param name="Notes">For the person who reviews: possible problems that only a person can judge.</param>
public sealed record LessonCheckResult(IReadOnlyList<ContentProblem> Problems, IReadOnlyList<ContentProblem> Notes);

/// <summary>Everything about a lesson's content that can be judged without the database.</summary>
public static partial class LessonContentRules
{
    private const int MaxIdLength = 64;
    private const int RandomIdLength = 36;

    // Never read by a child or shown as text, and so not seen by the reviewer either.
    private static readonly HashSet<string> _notText = new(StringComparer.Ordinal)
    {
        "id", "lessonId", "type", "island", "contentLanguage", "input", "group", "thinkingPose", "curriculum",
    };

    /// <summary>For a draft, which may be unfinished but not ambiguous.</summary>
    /// <returns>The content to store, or null with the problems.</returns>
    public static (string? Json, IReadOnlyList<ContentProblem> Problems) ReadDraft(JsonElement content)
    {
        var problems = new ProblemList();
        if (LessonJson.ReadStrict(content, problems) is not { } read)
        {
            return (null, problems.Found);
        }

        problems.AddRange(LessonFormat.Check(read).Where(problem => problem.Code == LessonProblems.UnknownField));
        return problems.Found.Count == 0 ? (LessonJson.Write(read), []) : (null, problems.Found);
    }

    public static LessonCheckResult CheckForReview(JsonElement content)
    {
        var problems = new ProblemList();
        var notes = new ProblemList();
        if (LessonJson.ReadStrict(content, problems) is not { } lesson)
        {
            return new(problems.Found, []);
        }

        problems.AddRange(LessonFormat.Check(lesson));
        CheckTexts(lesson, string.Empty, problems, notes);
        if (problems.Found.Count == 0)
        {
            var index = 0;
            foreach (var activity in lesson.GetProperty("activities").EnumerateArray())
            {
                SumCheck.Check(activity, ContentPath.Join("activities", index++), problems, notes);
            }
        }

        return new(problems.Found.DistinctBy(problem => (problem.Code, problem.Path)).ToList(), notes.Found);
    }

    private static void CheckTexts(JsonElement value, string path, ProblemList problems, ProblemList notes)
    {
        switch (value.ValueKind)
        {
            case JsonValueKind.Object:
                CheckLanguages(value, path, problems);
                foreach (var property in value.EnumerateObject())
                {
                    var childPath = ContentPath.Join(path, property.Name);
                    if (_notText.Contains(property.Name))
                    {
                        CheckNotShown(property.Value, childPath, problems);
                    }
                    else if (property.Name is "image" or "promptAudio" or "targetAudio")
                    {
                        CheckFileNames(property.Value, childPath, problems);
                    }
                    else
                    {
                        CheckTexts(property.Value, childPath, problems, notes);
                    }
                }

                break;
            case JsonValueKind.Array:
                var index = 0;
                foreach (var entry in value.EnumerateArray())
                {
                    CheckTexts(entry, ContentPath.Join(path, index++), problems, notes);
                }

                break;
            case JsonValueKind.String:
                CheckText(value.GetString()!, path, problems, notes);
                break;
        }
    }

    // Nothing may hide where nobody looks: these reach the children's devices with the lesson.
    private static void CheckNotShown(JsonElement value, string path, ProblemList problems)
    {
        switch (value.ValueKind)
        {
            case JsonValueKind.Object:
                foreach (var property in value.EnumerateObject())
                {
                    CheckNotShown(property.Value, ContentPath.Join(path, property.Name), problems);
                }

                break;
            case JsonValueKind.Array:
                var index = 0;
                foreach (var entry in value.EnumerateArray())
                {
                    CheckNotShown(entry, ContentPath.Join(path, index++), problems);
                }

                break;
            case JsonValueKind.String:
                var text = value.GetString()!;
                if ((text.Length > MaxIdLength ? LessonProblems.WrongLength : IsRandomId(text) ? null : FindTextProblem(text)) is { } code)
                {
                    problems.Add(code, path);
                }

                break;
        }
    }

    private static void CheckLanguages(JsonElement value, string path, ProblemList problems)
    {
        if (!SupportedLanguages.All.Any(language => value.TryGetProperty(language, out _)))
        {
            return;
        }

        foreach (var language in SupportedLanguages.All.Where(language => !value.TryGetProperty(language, out _)))
        {
            problems.Add(LessonProblems.MissingText, ContentPath.Join(path, language));
        }
    }

    private static void CheckText(string text, string path, ProblemList problems, ProblemList notes)
    {
        if (string.IsNullOrWhiteSpace(text) || text.Trim() == ActivityRules.Placeholder)
        {
            problems.Add(LessonProblems.MissingText, path);
            return;
        }

        if (FindTextProblem(text) is { } code)
        {
            problems.Add(code, path);
        }
        else if (ContactCheck.Find(text).Unclear is { } unclear)
        {
            notes.Add(unclear, path);
        }
    }

    /// <summary>For every text a person writes, also titles.</summary>
    /// <returns>The code of the first problem, or null.</returns>
    public static string? FindTextProblem(string text) =>
        LessonCharacters.FindProblem(text)
        ?? (Tag().IsMatch(text) ? LessonProblems.Markup : ContactCheck.Find(text).Certain);

    /// <summary>For titles and names. No reviewer sees a mark next to these, so what is unclear is refused as well.</summary>
    /// <returns>The code of the first problem, or null.</returns>
    public static string? FindNameProblem(string text) => FindTextProblem(text) ?? ContactCheck.Find(text).Unclear;

    /// <summary>For ids, which no reviewer sees. A random id (UUID) holds no words, but often digits like a phone number.</summary>
    /// <returns>The code of the first problem, or null.</returns>
    public static string? FindIdProblem(string id) => IsRandomId(id) ? null : FindNameProblem(id);

    private static bool IsRandomId(string text) => text.Length == RandomIdLength && Guid.TryParseExact(text, "D", out _);

    private static void CheckFileNames(JsonElement value, string path, ProblemList problems)
    {
        switch (value.ValueKind)
        {
            case JsonValueKind.Object:
                foreach (var property in value.EnumerateObject())
                {
                    CheckFileNames(property.Value, ContentPath.Join(path, property.Name), problems);
                }

                break;
            case JsonValueKind.String when !PackFileNames.IsValid(value.GetString()):
                problems.Add(LessonProblems.BadFileName, path);
                break;
        }
    }

    // A lesson about "<" and ">" is fine; only the start of a tag or a coded character is not.
    [GeneratedRegex(@"<[A-Za-z/!?]|&(#[0-9xX]|[A-Za-z]+;)")]
    private static partial Regex Tag();
}
