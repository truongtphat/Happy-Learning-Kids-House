---
category: delivery
title: "M16-06 MCP tools: pictures, Art corner, scenes, ideas"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-06
milestone: M16
feature: M16-FB
type: build
wave: 9
depends_on: [M16-04]
model: main
owns: [api/src/DreamyLearn.Api/Features/Mcp/Tools/Design/, api/src/DreamyLearn.Api/Features/Media/, api/tests/DreamyLearn.Api.Tests/Mcp/Design/]
---

# M16-06 MCP tools: pictures, Art corner, scenes, ideas

## Goal
Everything else can be designed too.

## Tools
`find_pictures`, `start_picture_upload`, `list_art_corner`, `propose_coloring_picture`, `propose_crayons`, `list_scenes`, `get_scene`, `propose_scene`, `propose_idea`, `update_proposal`, `withdraw_proposal`.

## Uploading a picture
1. `start_picture_upload` `{ name, use: 'lesson' | 'coloring' | 'background' | 'friend', source, tool }` gives a one-time address and the limits for that use.
2. The AI tool sends the file there itself (`PUT`). The address is the permission, because the tool's own program has no access to the connection. Picture data never goes through the conversation, which would be slow and costly.
3. The answer has the file name to use.

## Rules
- Address: 10 minutes, one use, 32 random bytes, tied to the person and never logged. PNG, JPG or WebP by content, not by name; at most 2 MB, and never SVG.
- The server decodes the picture, checks its size in points (≤ 4096 a side) and saves a clean copy as WebP without hidden data. This needs an image package; its choice is logged in the decision log with this card.
- `coloring`: lines on white become see-through as in M14-11, with the same rule and test pictures.
- `source` and `tool` are stored and shown at review.
- `propose_scene` runs the server's scene checks and says that places must be looked at in the editor. Checks that need a real screen (hidden by the card) run when you open it.
- Texts of an idea stay plain text.

## Tests to write
One file per tool as in M16-05. Upload: late, twice, guessed address, person paused meanwhile, wrong type, too large, a picture that unpacks to something huge, location data removed.

**Attack tests of this card:** D4, E7, E8 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
**Built (2026-12-25).** Eleven tools in `Features/Mcp/Tools/Design/`; the upload in `Features/Media/Uploads/` and `Features/Media/Pictures/`; migration `AddPictureUpload`; the Studio shows source and tool under "Where the pictures come from".

| Different from the card, or worth knowing | Why |
|---|---|
| Package `SkiaSharp` 4.159.0 | [Decision log](../../../06-decisions/decision-log.md) |
| Every use has its own size, from the Studio and the lesson guide (`PictureUse.cs`) | A scene may have only 200 KB in all, and an AI tool cannot shrink pictures well |
| `Friend` loses the white around the figure, with the Studio's rule | Else every friend would stand in a white box |
| A refused file uses the address up | "One use" without exceptions |
| `list_art_corner` also shows hidden crayon boxes, but no hidden pictures | A crayon proposal replaces all boxes; one left out would be gone |
| `find_pictures`, `start_picture_upload`, `update_proposal`, `withdraw_proposal` are for every area; changing a proposal needs its area | As in the plan. Taking back is always possible |
| The rules are tested with the same numbers and small patterns as in the Studio; the picture files in the tests are drawn by the tests | M14-11 has no picture files |
| All tools except pictures are tested in one file | They share most steps |

**Limit:** AI tools that may not reach the internet themselves, such as some websites, cannot send a file. They can use the library.
