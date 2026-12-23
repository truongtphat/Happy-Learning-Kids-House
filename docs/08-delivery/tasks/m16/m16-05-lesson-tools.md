---
category: delivery
title: "M16-05 MCP tools: lessons and curriculum"
status: todo
updated: 2026-12-23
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
