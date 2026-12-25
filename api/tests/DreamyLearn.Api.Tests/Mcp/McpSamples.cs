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
        "find_pictures" => [null, new { search = "boat", onlyOwn = true }],
        "start_picture_upload" => [new { name = "Boat", use = "Lesson", source = "Own", tool = "Painter" }],
        "list_art_corner" or "list_scenes" => [null],
        "get_scene" => [new { sceneId = staffId }],
        "propose_coloring_picture" => [new { name = new { en = "Boat", vi = "Thuyền" }, theme = "sea", picture = "missing.webp" }],
        "propose_crayons" => [new { boxes = Array.Empty<object>(), sizes = new[] { 12, 48 } }],
        "propose_scene" => [new { name = new { en = "Pond", vi = "Ao" }, scene = new { } }],
        "propose_idea" => [new { title = "A music island", text = "Children hear and play." }],
        "update_proposal" => [new { proposalId = staffId, content = new { } }],
        "withdraw_proposal" => [new { proposalId = staffId }],
        _ => throw new ArgumentOutOfRangeException(nameof(tool), tool, "This tool needs a sample here."),
    };
}
