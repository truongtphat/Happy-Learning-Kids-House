---
category: delivery
title: "M16-10 Guides for the AI"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-10
milestone: M16
feature: M16-FB
type: build
wave: 9
depends_on: [M16-04]
model: main
owns: [content/ai-guides/, api/src/DreamyLearn.Api/Features/Mcp/Guides/, docs/03-content/]
---

# M16-10 Guides for the AI

## Goal
Any AI writes lessons that fit us, without knowing the repo.

## Files
| Guide | Contains |
|---|---|
| `start.md` | what DreamyLearn is, rules for children's content, order of work, what the AI cannot do |
| `lessons.md` | one goal, 3–5 activities, easy to hard, kind feedback; the format; a full good example for each of the five activity types; common mistakes |
| `vietnamese.md` | approved words ("con", "ảnh đại diện"), tone, when the taught language stays |
| `curriculum.md` | how to choose goals; topics yes, textbook texts and pictures never |
| `art.md` | coloring pictures, picture style, prompts, no brands |
| `scenes.md` | the choices, calm scenery, limits, places |
| `ideas.md` | what a useful idea for a new island or feature answers |

## Rules
- Made from the existing docs and the `author-lesson` and `brand-art` skills. Facts that code knows (lists, limits, format) are filled in by the server from the same source as the checks, never typed twice.
- At most 1,500 words each. The API includes them when it is built; `get_guide` without a name lists them.
- Also offered as MCP resources, and as three prompts: "Design a lesson", "Improve the Vietnamese", "Fill a curriculum gap".
- Public content only: no internal plans, addresses or names.

## Tests to write
| Test file | Asserts |
|---|---|
| `Mcp/GuideTests.cs` | each guide found; word limit; every example passes the checks; lists equal those in the code |

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
