---
category: content
title: "Designing with your own AI tool"
status: living
updated: 2026-12-26
related:
  - 01-product/ai-access-spec.md
  - 03-content/content-workflow.md
  - 03-content/making-scenes.md
  - 05-policies/ai-access-security.md
---

# Designing with your own AI tool

Claude Code or Codex can make lessons, coloring pictures, scenes and ideas for DreamyLearn. **It only makes drafts. A person reads each one and decides.**

## Connect
1. An admin turns AI access on: **Studio → AI access**.
2. **Studio → AI access** also shows the commands for your tool, with the right address. For Claude Code: `claude mcp add --transport http dreamylearn <address>/mcp`, then `/mcp` and sign in. For Codex: `codex mcp add dreamylearn --url <address>/mcp`, then `codex mcp login dreamylearn` (Codex 0.180.0 or later).
3. The Studio asks if the tool may connect. Press **Allow** only if you started it yourself just now.

Someone without an account can request one on the sign-in page. They get a check word and tell it to the admin outside the app; the admin needs it to approve.

## Guests
For a short try without an account: **AI access → Guests → New guest access**. Choose areas and an end date, copy the key once and give it to the person privately. The key works only for AI tools and is shown only at that moment. A guest has 300 calls a day.

## Good requests
Name the goal, the child and what is special. The tool reads our guides by itself.

| Instead of | Better |
|---|---|
| "Make a math lesson" | "Find a grade 1 math goal with few lessons and make one lesson for it. Five questions, animals of the farm" |
| "Translate it" | "Read the Vietnamese of 'Count to five' like a teacher in Vietnam and make it sound natural for a six-year-old" |
| "Make it nicer" | "Children guess at question 3. Make the wrong answers clearly different" |

Ready-made requests in the tool: *Design a lesson*, *Improve the Vietnamese*, *Fill a curriculum gap*. Ask for one thing at a time: you read every word afterwards.

## Review
Everything waits in the **Inbox**.

- **Lesson:** every text in both languages, the right answer of each question, and what the check found unclear. Try it as a child, then approve and publish, or send it back with a reason.
- **Coloring picture, crayons, scene, level:** accept makes a draft or a new entry in the Studio. Nothing reaches a child before you publish there.
- **Idea:** keep it or decline it. Building it is a task of its own.

Write the reason as you would to a colleague. The tool reads it and can correct the work.

## End access
- **One tool:** AI access → Disconnect. **A guest:** End access. **A person:** pause. **Everything:** the main switch.
- It works at once. Calls that are saving at that moment finish first; afterwards nothing is saved.
- Accepted and published work stays.

## Limits
See [limits](../01-product/ai-access-spec.md#limits). Usage and how much of the work was accepted: **AI access → Usage**.
