---
category: content
title: "Content workflow (CMS)"
status: decided
updated: 2026-12-25
related:
  - 03-content/lesson-pack-format.md
  - 03-content/curriculum.md
---

# Content workflow (CMS)

Content is written in the **admin CMS** with **AI-assisted drafting**. **Teachers and partners** can be authors, and **a human always reviews before publishing**. AI tools make drafts and proposals; **only an admin publishes them**.

## Roles
| Role | Can |
|---|---|
| `admin` | Everything, including managing staff and voices |
| `author` | Create and edit their own drafts, submit for review |
| `reviewer` | Preview, request changes, approve and publish |

## Flow

```
Author (you / teacher)                   Reviewer (you)                 System
  │ "Draft with AI": objective, level,   │                              │
  │  activity types → LLM returns JSON   │                              │
  │  validated against lesson-schema     │                              │
  │ edit text EN/VI, pick/upload images  │                              │
  │ upload human audio (optional)        │                              │
  │ submit ─────────────────────────────►│ preview in the real player   │
  │                                      │ approve / request changes ──►│ generate missing TTS
  │                                      │                              │ encode Opus, optimize images
  │                                      │                              │ build pack → R2, bump version
```

Statuses: `draft → in_review → published → archived`.

## Rules
- AI drafts are **never auto-published**. A human reviews every child-facing text, every translation and every image.
- AI-generated images must be original, with no copyrighted characters or brands. Keep a log of prompts and tools.
- Every lesson must pass schema validation and include curriculum tags before review (see [curriculum](curriculum.md)).

## Guides for AI tools
AI tools of other people do not know this repo. They read seven short guides through MCP (`get_guide`, or as attached files): start, lessons, vietnamese, curriculum, art, scenes, ideas. Three ready-made requests stand in the menu of the tool: design a lesson, improve the Vietnamese, fill a curriculum gap.

- **Where:** `api/src/DreamyLearn.Api/Features/Mcp/Guides/*.md`. They are part of the program, so they always fit the version that runs.
- **Limits and lists are never typed:** write `{{lesson.choices}}`; `GuideFacts.cs` fills it in from the same place as the checks. A test fails for unknown and unused names.
- **Examples are tested** with the real checks. At most 1,500 words each.
- They are public to every connected tool: no internal plans, addresses or names.
- When a writing, art or scene rule changes in these docs, change the guide in the same commit.
- The Studio shows the most frequent problems (AI access → Usage): the same one again and again means that a guide is not clear.
