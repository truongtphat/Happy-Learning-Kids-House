---
category: delivery
title: "M16-08 Studio: inbox"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-08
milestone: M16
feature: M16-FC
type: build
wave: 8
depends_on: [M16-03, M16-07]
model: main
owns: [apps/admin/src/features/ai-access/inbox/, apps/admin/src/features/lessons/, apps/admin/src/features/dashboard/]
---

# M16-08 Studio: inbox

## Goal
You see everything that waits for you in one place and decide quickly.

## Files
`inbox/InboxScreen.tsx`, `ProposalScreen.tsx`, one small view per kind (`SceneProposal`, `PictureProposal`, `CrayonsProposal`, `LevelProposal`, `IdeaProposal`), `DecisionBar.tsx`; `lessons/VersionScreen.tsx` and `dashboard/home-tasks.ts` show AI-made work.

## Rules
- The inbox has lessons in review and open proposals, oldest first, with filters by kind and person.
- **Look before deciding:** scenes in the real frame of M15-08 without handles; coloring pictures on the real desk of M14-11; crayons as crayons; levels as before and after; ideas as text.
- **"All texts"** lists every text in both languages, also picture descriptions, feedback and spoken text, with the correct answer of each question. Publishing and accepting send the hash of what was shown.
- Pictures that wait for acceptance are not in the library list: a proposal names them with their ids; the preview of a lesson needs the same (`preview-pictures.ts`).
- No "accept all".
- "Accept as draft" opens the right editor. The button never says "publish".
- Decline needs a reason, because the AI reads it and does better.
- Lessons show what changed since the published version: added, removed and changed activities and texts, both languages.
- "Made with … by …" on every item, and the source of uploaded pictures.
- Contributors see the same list with only their own work and no buttons to decide.

## Tests to write
| Test file | Asserts |
|---|---|
| `InboxScreen.test.tsx` | order, filters, empty, contributor view |
| `ProposalScreen.test.tsx` | each kind; reason needed; changed since |
| `lesson-diff.test.ts` | added, removed, changed, only Vietnamese changed |

**Attack tests of this card:** D12 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `i18n-check` skill.

## Report
**Built (2026-12-25).**

| Different from the card, or worth knowing | Why |
|---|---|
| Contributors open their lesson at `/inbox/lessons/…`, staff are sent on to the editor. `GET` of a version and of a picture now also answer contributors, for their own work and what children have | They could not see their own lesson at all |
| New address `GET /staff/inbox/lessons`, new column `sent_at` | "Oldest first" needs the time a lesson was sent |
| A version names its pictures with ids | The preview shows pictures that are not in the library yet |
| "All texts" lists every field except fixed ones, also a field nobody knows | A text hidden in an unexpected place must be seen |
| The test for D12 checks that only single proposals have addresses to decide; the Studio's part is in `InboxScreen.test.tsx` | |
| The source of uploaded pictures is not shown yet | `media_asset` gets it with M16-06 |
| A new order of levels says "Use this order", not "Accept as draft" | It makes no draft, it changes the order. Only levels without lessons can move, so children do not notice; an order that is not possible is shown as a problem |
| Unapproved contributors have no inbox | The server refuses it |
