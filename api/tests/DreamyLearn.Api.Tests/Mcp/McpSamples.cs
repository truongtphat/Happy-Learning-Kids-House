namespace DreamyLearn.Api.Tests.Mcp;

/// <summary>A few ways to call each tool. A new tool without a sample fails the tests that try them all.</summary>
public static class McpSamples
{
    public static IReadOnlyList<object?> For(string tool, Guid staffId) => tool switch
    {
        "get_guide" => [null, new { name = "start" }],
        "list_my_work" => [new { kind = "Lessons" }, new { kind = "Proposals", cursor = staffId }],
        "list_curriculum" => [null, new { subject = "math", onlyWithoutLessons = true }],
        "list_levels" or "list_missing_audio" => [null],
        "propose_level" => [new { island = "stories", title = new { en = "Extra", vi = "Thêm" } }, new { island = "stories", order = Array.Empty<Guid>() }],
        "list_lessons" => [null, new { search = "count" }],
        "get_lesson" or "check_lesson" or "start_lesson_version" => [new { lessonId = staffId }],
        "create_lesson" => [new { levelId = staffId, title = new { en = "One", vi = "Một" }, content = new { } }],
        "update_lesson" => [new { lessonId = staffId, version = 1, content = new { }, seenHash = "x" }],
        "submit_lesson" => [new { lessonId = staffId, version = 1 }],
        _ => throw new ArgumentOutOfRangeException(nameof(tool), tool, "This tool needs a sample here."),
    };
}
