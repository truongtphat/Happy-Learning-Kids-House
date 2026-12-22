---
category: delivery
title: "M8-04 New lesson screen with bottom feedback"
status: done
updated: 2026-12-22
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M8-04
milestone: M8
feature: M8-FB
type: build
wave: 3
depends_on: [M8-03]
model: main
owns: [apps/kids/src/features/lesson-player/, apps/kids/src/features/preview/, apps/kids/src/locales/]
---

# M8-04 New lesson screen with bottom feedback

## Goal
Nunu asks, the child answers, the bottom bar replies. Nothing important is ever below the screen edge.

## Files
| File | Change |
|---|---|
| `LessonRun.tsx` | Three rows filling `100dvh`: top (Back, `ProgressSteps`), stage, `BottomBar`. ≥ 900 px: Nunu left, bubble and answers right. Below: Nunu and bubble in one row, answers under them |
| `FeedbackPanel.tsx` | Removed; the bottom bar shows the message, and the hint after the 2nd try |
| `LeaveQuestion.tsx` (new) | Back asks once: "Leave the lesson?", main button "Keep playing". Focus stays inside, Escape keeps playing |
| `LessonPlayerScreen.tsx`, `PreviewScreen.tsx` | Same frame for loading, error and preview |
| `en.json`, `vi.json` | `lesson.leaveTitle`, `leaveText`, `stay`, `leave`. The Vietnamese comes from the prototype and needs the user's review |

## Rules
- Scoring, session logic, metrics, time limit and audio behavior stay exactly as they are.
- Screens under 760 px high use the compact sizes (Nunu 64 px, prompt 28 px), targets stay ≥ 56 px and answers ≥ 96 px (`ux-ui-guidelines.md` §3).
- After a right answer the focus moves to Next.
- A demo lesson leaves to `/try`, as today.

## Tests to write
| Test file | Asserts |
|---|---|
| `LessonRun.test.tsx` | right → message and Next; wrong → message, answer can be changed; hint only from the 2nd try |
| `LeaveQuestion.test.tsx` | opens on Back; Keep playing and Escape close it; Leave goes to the island; time limit still applies |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
Done 2026-12-22. New `LessonFrame` and `LeaveQuestion`; `FeedbackPanel` removed. After a wrong answer Check is hidden until the answer changes (before, it was shown disabled). The island screen now has Map as its only way back.
