---
category: delivery
title: "M16-09 Studio: usage metrics"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-09
milestone: M16
feature: M16-FC
type: build
wave: 9
depends_on: [M16-04, M16-07]
model: main
owns: [apps/admin/src/features/ai-access/usage/]
---

# M16-09 Studio: usage metrics

## Goal
Answer three questions: Is it used? Does it work? Is the result good?

## Page
| Part | Shows |
|---|---|
| Top | Last 7, 30 or 90 days: calls, share of errors, drafts and proposals made, share accepted |
| Calls per day | Bars, by AI tool |
| Tools | Table: MCP tool, calls, errors, average time, last used |
| People | Table: person, calls, made, accepted, declined, average rounds until accepted (admin only) |
| Most frequent problems | Check codes with counts and a link to the matching guide |

## Rules
- Uses the `dataviz` skill. Every chart also exists as a table; no meaning by color alone.
- "Accepted" counts decided items only, and shows the number too: "8 of 10".
- Fewer than 5 decisions: numbers without percent.
- No ranking of people; sorted by name.
- Contributors see their own numbers.
- Note on the page: what is not recorded, and that costs of the AI are in the person's own account.

## Tests to write
| Test file | Asserts |
|---|---|
| `usage-numbers.test.ts` | shares, few decisions, days without calls |
| `UsageScreen.test.tsx` | admin and contributor, empty, error |

**Attack tests of this card:** E5, E6 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `i18n-check` skill.

## Report
**Built (2026-12-25).** `features/ai-access/usage/`, as the tab "Usage" under AI access; contributors have it too. Looked at in the browser with sample numbers: desktop, phone, both languages.

| Different from the card, or worth knowing | Why |
|---|---|
| One row of bars for each AI tool, all with the same scale and color, instead of colored parts in one bar | Nothing depends on color, and the calm palette has no colors for this. At most four rows; the smaller ones join as "Other tools" |
| One table shows the same numbers as the bars; a day is also read by pointer or arrow keys | A focus stop for each of 90 bars would be tiring |
| The guide is named, not linked | Guides are texts for AI tools (M16-10); the Studio has no page for them |
| The API now records the first problem in the content instead of only `invalid_content`, also when the call itself worked | Otherwise the list could not show which guide is unclear |
| E5 and E6 are tested on the server, E6 also on the page | Names are cleaned there and shown as plain text here |
