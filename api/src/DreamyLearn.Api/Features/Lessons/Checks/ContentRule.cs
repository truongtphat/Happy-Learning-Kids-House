using System.Text.Json;

namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <summary>Checks one value and reports what is wrong with it. The small rules below are put together to the format of a lesson.</summary>
public delegate void ContentRule(JsonElement value, string path, ProblemList problems);

public sealed record ContentField(string Name, ContentRule Rule, bool IsOptional = false);

public static class ContentRules
{
    public static ContentRule Text(int maxLength = int.MaxValue, bool trims = false) => (value, path, problems) =>
    {
        if (value.ValueKind != JsonValueKind.String)
        {
            problems.Add(LessonProblems.WrongType, path);
            return;
        }

        var text = value.GetString()!;
        // Like the apps: an emoji counts as one character.
        var length = (trims ? text.Trim() : text).EnumerateRunes().Count();
        if (length == 0 || length > maxLength)
        {
            problems.Add(LessonProblems.WrongLength, path);
        }
    };

    public static ContentRule OneOf(IReadOnlyCollection<string> values) => (value, path, problems) =>
    {
        if (value.ValueKind != JsonValueKind.String)
        {
            problems.Add(LessonProblems.WrongType, path);
        }
        else if (!values.Contains(value.GetString()!, StringComparer.Ordinal))
        {
            problems.Add(LessonProblems.UnknownValue, path);
        }
    };

    public static ContentRule Whole(int min, int max = int.MaxValue) => (value, path, problems) =>
    {
        if (value.ValueKind != JsonValueKind.Number || !value.TryGetInt32(out var number))
        {
            problems.Add(LessonProblems.WrongType, path);
        }
        else if (number < min || number > max)
        {
            problems.Add(LessonProblems.OutOfRange, path);
        }
    };

    public static ContentRule Flag { get; } = (value, path, problems) =>
    {
        if (value.ValueKind is not (JsonValueKind.True or JsonValueKind.False))
        {
            problems.Add(LessonProblems.WrongType, path);
        }
    };

    public static ContentRule ListOf(ContentRule entryRule, int min = 0, int max = int.MaxValue) => (value, path, problems) =>
    {
        if (value.ValueKind != JsonValueKind.Array)
        {
            problems.Add(LessonProblems.WrongType, path);
            return;
        }

        if (value.GetArrayLength() < min || value.GetArrayLength() > max)
        {
            problems.Add(LessonProblems.WrongCount, path);
        }

        var index = 0;
        foreach (var entry in value.EnumerateArray())
        {
            entryRule(entry, ContentPath.Join(path, index++), problems);
        }
    };

    /// <summary>Names nobody chose in advance, all with the same kind of value.</summary>
    public static ContentRule ListOf(ContentRule entryRule, NumberRange range) => ListOf(entryRule, range.Min, range.Max);

    public static ContentRule Whole(NumberRange range) => Whole(range.Min, range.Max);

    public static ContentRule MapOf(ContentRule entryRule) => (value, path, problems) =>
    {
        if (value.ValueKind != JsonValueKind.Object)
        {
            problems.Add(LessonProblems.WrongType, path);
            return;
        }

        foreach (var property in value.EnumerateObject())
        {
            if (property.Name.Length == 0)
            {
                problems.Add(LessonProblems.WrongLength, path);
            }

            entryRule(property.Value, ContentPath.Join(path, property.Name), problems);
        }
    };

    public static ContentRule Shape(params IReadOnlyList<ContentField> fields)
    {
        var byName = fields.ToDictionary(field => field.Name, StringComparer.Ordinal);
        return (value, path, problems) =>
        {
            if (value.ValueKind != JsonValueKind.Object)
            {
                problems.Add(LessonProblems.WrongType, path);
                return;
            }

            foreach (var property in value.EnumerateObject())
            {
                var fieldPath = ContentPath.Join(path, property.Name);
                if (byName.TryGetValue(property.Name, out var field))
                {
                    field.Rule(property.Value, fieldPath, problems);
                }
                else
                {
                    problems.Add(LessonProblems.UnknownField, fieldPath);
                }
            }

            foreach (var field in fields.Where(field => !field.IsOptional && !value.TryGetProperty(field.Name, out _)))
            {
                problems.Add(LessonProblems.MissingField, ContentPath.Join(path, field.Name));
            }
        };
    }

    /// <summary>Plain text where it is the same in every language, else one text per language.</summary>
    public static ContentRule EitherTextOr(ContentRule text, ContentRule shape) => (value, path, problems) =>
        (value.ValueKind == JsonValueKind.String ? text : shape)(value, path, problems);
}
