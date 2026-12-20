using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Curriculum;

public sealed record CurriculumRef(string Framework, string Subject, string Level, string Code);

// Keeps curriculum_tag and lesson_curriculum in step with the `curriculum` list inside a lesson's JSON,
// so the parent dashboard can show progress per skill.
public static class LessonCurriculumSync
{
    private static readonly Dictionary<string, string> _subjectByFramework = new()
    {
        ["vn-gdpt-2018"] = "math",
        ["cambridge-yle"] = "english",
    };

    public static IReadOnlyList<CurriculumRef> Parse(string contentJson)
    {
        try
        {
            using var document = JsonDocument.Parse(contentJson);
            if (document.RootElement.ValueKind != JsonValueKind.Object
                || !document.RootElement.TryGetProperty("curriculum", out var list)
                || list.ValueKind != JsonValueKind.Array)
            {
                return [];
            }

            return list.EnumerateArray()
                .Select(ReadRef)
                .OfType<CurriculumRef>()
                .DistinctBy(reference => (reference.Framework, reference.Code))
                .ToList();
        }
        catch (JsonException)
        {
            return [];
        }
    }

    public static async Task SyncAsync(
        DreamyLearnDbContext db,
        Guid lessonId,
        string contentJson,
        CancellationToken cancellationToken)
    {
        var wanted = new List<CurriculumTag>();
        foreach (var reference in Parse(contentJson))
        {
            wanted.Add(await FindOrAddTagAsync(db, reference, cancellationToken));
        }

        var existing = await db.LessonCurriculums
            .Where(link => link.LessonId == lessonId)
            .ToListAsync(cancellationToken);
        var wantedIds = wanted.Select(tag => tag.Id).ToHashSet();

        db.LessonCurriculums.RemoveRange(existing.Where(link => !wantedIds.Contains(link.CurriculumTagId)));
        var existingIds = existing.Select(link => link.CurriculumTagId).ToHashSet();
        foreach (var tag in wanted.Where(tag => !existingIds.Contains(tag.Id)))
        {
            db.LessonCurriculums.Add(new LessonCurriculum { LessonId = lessonId, CurriculumTagId = tag.Id });
        }
    }

    private static async Task<CurriculumTag> FindOrAddTagAsync(
        DreamyLearnDbContext db,
        CurriculumRef reference,
        CancellationToken cancellationToken)
    {
        // Tags added earlier in the same unit of work are not in the database yet.
        var tag = db.CurriculumTags.Local.FirstOrDefault(candidate => Matches(candidate, reference))
            ?? await db.CurriculumTags.FirstOrDefaultAsync(
                candidate => candidate.Framework == reference.Framework && candidate.Code == reference.Code,
                cancellationToken);
        if (tag is not null)
        {
            return tag;
        }

        tag = new CurriculumTag
        {
            Id = Guid.NewGuid(),
            Framework = reference.Framework,
            Subject = reference.Subject,
            GradeOrLevel = reference.Level,
            Code = reference.Code,
            DescriptionJson = "{}",
        };
        db.CurriculumTags.Add(tag);
        return tag;
    }

    private static bool Matches(CurriculumTag tag, CurriculumRef reference) =>
        tag.Framework == reference.Framework && tag.Code == reference.Code;

    private static CurriculumRef? ReadRef(JsonElement element)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        var framework = ReadString(element, "framework");
        var code = ReadString(element, "code");
        if (framework is null || code is null)
        {
            return null;
        }

        var subject = ReadString(element, "subject") ?? _subjectByFramework.GetValueOrDefault(framework, "general");
        return new CurriculumRef(framework, subject, ReadLevel(element), code);
    }

    private static string ReadLevel(JsonElement element)
    {
        var level = ReadString(element, "level");
        if (level is not null)
        {
            return level;
        }

        return element.TryGetProperty("grade", out var grade) && grade.TryGetInt32(out var number)
            ? $"grade-{number}"
            : "unspecified";
    }

    private static string? ReadString(JsonElement element, string name) =>
        element.TryGetProperty(name, out var value)
        && value.ValueKind == JsonValueKind.String
        && !string.IsNullOrWhiteSpace(value.GetString())
            ? value.GetString()
            : null;
}
