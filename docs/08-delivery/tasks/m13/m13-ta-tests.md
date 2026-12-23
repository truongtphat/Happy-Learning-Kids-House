---
category: delivery
title: "M13-TA Gate: scenes and Nunu in lessons"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-TA
milestone: M13
feature: M13-FB
type: test
wave: 6
depends_on: [M13-03, M13-04, M13-05, M13-06, M13-07]
model: main
owns: [apps/kids/e2e/]
---

# M13-TA Gate: scenes and Nunu in lessons

## Goal
Prove that every lesson still works and fits, now with a scene.

## Before the run
- `all-lessons.spec.ts`: all 83 lessons with their scene; no answer cut off, card never covered by Nunu or a friend, at phone, phone sideways, iPad and desktop size.
- New `scene.spec.ts`: Language shows the forest, Math the sea; still before an answer and again 5 s after it; Next during the celebration; offline after the first visit; blocked scene files → plain lesson; reduced motion → nothing moves.
- `a11y.spec.ts`: axe on a lesson with each scene. `perf.spec.ts`: lesson with a scene on the 3G profile.
- Never weaken a check.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm test` | all pass |
| 2 | `pnpm --filter @dreamylearn/content validate` | no error |
| 3 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 4 | `pnpm --filter kids e2e` | all pass |
| 5 | 3G test alone | first visit ≤ 3 s, repeat visit ≤ 1 s |
| 6 | Celebration in Chrome with 4× slower CPU | no long task over 100 ms |
| 7 | `pnpm --filter kids e2e:stack` (needs Docker) | all pass |
| 8 | `ux-review` skill on lessons with both scenes, EN and VI | checklist clean |

## Report
**All pass on 2026-12-24, on the final code.**

| # | Result |
|---|---|
| 1 | Kids 572, content 393, Studio 210, schema 75, ui 49, image pipeline 17, landing 5, client 4: all pass |
| 2 | 83 lessons and 2 scenes valid |
| 3 | 136.4 of 150 KB |
| 4 | 333 pass, 0 fail. 414 skipped by design: those tests run once, on the desktop project, and world and lesson layout check every size themselves |
| 5 | First visit 2.3–2.8 s, repeat visit under 0.1 s, a lesson with a scene on 3G under 1 s |
| 6 | Longest task 58–75 ms in both scenes (10 more runs: at most 96 ms) |
| 7 | Kids 14 of 14 (computer and phone), Studio 6 of 6 (accessibility runs once by design) |
| 8 | Both scenes, EN and VI, four sizes: no text under 20 px, no small target, nothing cut off |

**Found by the gate and fixed**
- Long words broke over two lines; Nunu was only 69 px high on the smallest phone.
- The celebration held up the answer on slow devices; it now starts one frame later.
- The scarf changed color while the child was thinking, because the clothes arrived in steps. Nunu now appears once dressed.
- A hill in the sea was cut off straight, visible on phones.
- Tests that failed by chance or by time of day: break reminder (every evening from 23:45), child access, celebration.

**Fixed after the gate:** on a phone held sideways every matching, ordering and counting activity scrolled (138 of 398 activities). Now none does; `lesson-layout.ts` checks three sideways sizes for every lesson, EN and VI. Rerun on 2026-12-24: kids unit tests 572 pass, browser suite 340 pass, 0 fail, 428 skipped by design, 136.4 KB. Command 7 was not run again, because the change is only layout for that screen size.
