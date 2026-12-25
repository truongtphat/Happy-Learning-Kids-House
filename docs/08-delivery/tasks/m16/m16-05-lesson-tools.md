---
category: delivery
title: "M16-05 MCP tools: lessons and curriculum"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-05
milestone: M16
feature: M16-FB
type: build
wave: 9
depends_on: [M16-04]
model: main
owns: [api/src/DreamyLearn.Api/Features/Mcp/Tools/Lessons/, api/tests/DreamyLearn.Api.Tests/Mcp/Lessons/]
---

# M16-05 MCP tools: lessons and curriculum

## Goal
An AI can plan, write, check, correct and send a lesson without the Studio.

## Tools
`list_curriculum`, `list_levels`, `list_lessons`, `get_lesson`, `create_lesson`, `start_lesson_version`, `update_lesson`, `check_lesson`, `submit_lesson`, `list_missing_audio`, `propose_level`.

```csharp
[McpServerTool(Name = "create_lesson"), Description("Creates a new lesson as a draft. A person reviews and publishes it. Read get_guide('lessons') first.")]
public async Task<ToolAnswer> CreateLessonAsync(string levelId, string slug, LocalizedInput title, JsonElement content, CancellationToken cancellationToken)
```

## Rules
- Descriptions say when to use a tool, what comes back, and what comes next. No tool says "publish".
- `create_lesson` and `update_lesson` save and answer with all problems at once, so no second call is needed.
- `update_lesson` takes the whole content and the `updatedAt` it saw; an older one → `changed_since`.
- Only own drafts. Admin's key: own drafts too, not those of others.
- `get_lesson` for someone else's unpublished version: the same "not found" as for an unknown one.
- `list_lessons` searches titles and goals in both languages without accents, so the AI can avoid repeats.
- The Studio link is `/lessons/{id}/versions/{n}`; the preview there works as for any draft.

## Tests to write
One file per tool: right use, wrong input, other person's draft, missing area. Plus one story: find a goal without lessons → create with two mistakes → read the problems → correct → send → state in `list_my_work`.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0.

## Report
**Built (2026-12-25).** Eleven tools in `Features/Mcp/Tools/Lessons/`.

| Different from the card, or worth knowing | Why |
|---|---|
| `update_lesson` takes `seenHash` (the `contentHash` of the answer before), not `updatedAt` | A version stores no time of change, and the hash names exactly what was read |
| Links go to `/inbox/lessons/{id}/{n}` | Contributors cannot open the editor; staff are sent on to it (M16-08) |
| Lesson id, island, level and language are filled in from the level | The AI cannot get them wrong; a different value is refused |
| `start_lesson_version` copies the person's own newest version or the published one, never someone else's draft; one open version per person and lesson | A copy would have shown a hidden draft |
| A tool has the rights of a contributor, also for an admin | Work of others is changed in the Studio |
| At most 20 open lessons made with tools, in review included (an admin 200) | Lessons by hand in the Studio do not count |
| The check before review now also names an unknown goal while other things are wrong; missing files still come only when the rest is right | Fewer rounds. A pack can be planned only from a correct lesson |
| An order of levels that is not possible is refused when it is proposed | Before, only the admin noticed, when accepting |
| Area missing is tested for all tools together in `LevelToolsTests` | One table instead of eleven equal tests |
