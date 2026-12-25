using System.ComponentModel;
using ModelContextProtocol.Server;

namespace DreamyLearn.Api.Features.Mcp.Guides;

/// <summary>Ready-made requests that a person picks from a menu of the AI tool.</summary>
[McpServerPromptType]
public sealed class LessonPrompts
{
    private const string AtTheEnd = " Send it to review only after I have said yes, and tell me what you are unsure about.";

    [McpServerPrompt(Name = "design_lesson", Title = "Design a lesson")]
    [Description("Plans a new lesson with you and saves it as a draft.")]
    public static string DesignLesson([Description("What children should learn, such as: tell the time to the full hour.")] string goal) =>
        $"Design one new lesson for DreamyLearn. Children should learn: {goal}\n\n"
        + "First read the guides start, lessons, vietnamese and curriculum. Look with list_lessons whether it exists already, and choose the level and the learning goal. "
        + "Show me the plan in a few lines: the goal, the level, and each question with its answer. After my yes, create the draft and correct everything the answer lists."
        + AtTheEnd;

    [McpServerPrompt(Name = "improve_vietnamese", Title = "Improve the Vietnamese")]
    [Description("Reads the Vietnamese of a lesson like a teacher and proposes better sentences.")]
    public static string ImproveVietnamese([Description("The title of the lesson.")] string lesson) =>
        $"Improve the Vietnamese of this DreamyLearn lesson: {lesson}\n\n"
        + "First read the guides vietnamese and lessons. Find the lesson with list_lessons and read it with get_lesson. "
        + "Show me a table with each sentence you would change, the better one, and why. Change only the Vietnamese, not the questions or answers. "
        + "After my yes, make the changes: in the draft if it is one, else in a new version."
        + AtTheEnd;

    [McpServerPrompt(Name = "fill_curriculum_gap", Title = "Fill a curriculum gap")]
    [Description("Finds learning goals with few lessons and makes one for the goal you choose.")]
    public static string FillCurriculumGap([Description("math, english or vietnamese.")] string subject) =>
        $"Find a gap in the DreamyLearn curriculum and fill it. Subject: {subject}\n\n"
        + "First read the guides start, curriculum, lessons and vietnamese. Use list_curriculum, where the goals with the fewest lessons come first, and list_levels. "
        + "Propose the three goals that children need next, with a reason for each, and let me choose. Then plan one lesson, show me the plan, and create the draft after my yes."
        + AtTheEnd;
}
