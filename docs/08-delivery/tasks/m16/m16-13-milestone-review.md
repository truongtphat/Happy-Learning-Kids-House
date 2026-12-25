---
category: delivery
title: "M16-13 Milestone review"
status: done
updated: 2026-12-26
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-13
milestone: M16
feature: M16-REV
type: review
wave: 14
depends_on: [M16-12]
model: main
owns: []
---

# M16-13 Milestone review

## Goal
Close M16.

## Steps
1. README, **asked for by the user on 2026-12-25: AI must be clearly visible, with demos.** Move "AI factor" up, right after the introduction, with short recordings of the real app:
   - "Design lessons with your own AI": connect a tool, it makes a lesson, a person reviews and publishes, a child plays it;
   - the check for people: inbox, the review with every text, accept or decline;
   - what exists already: a lesson draft from a topic, and AI voices, if they can be shown without a paid key; otherwise say so in words.
   Only what really works; the [media rules](../../../07-engineering/readme-maintenance.md) apply.
2. `docs/03-content/designing-with-ai.md`: connect, good requests, review, disconnect a tool, guests.
3. Skills and project-rules check: `author-lesson` may use the tools instead of files; decide which is the main way.
4. **Full end-to-end run and demos** of everything new, then stop for the user's review ([rule](../../execution-model.md#end-to-end-run-and-demos-for-the-user)).
5. Cleanup; data model, tech stack and content workflow match the code.
6. Decide with the user when M17 (AI inside the Studio) starts.
7. Update `status.md`; after the approval, pull request to `main`.

## Report
2026-12-26, merged on the user's [standing approval](../../../06-decisions/decision-log.md).

| Step | Result |
|---|---|
| 1 | "AI factor" stands right after the introduction, with two recordings of the real app: from connecting a tool to a child playing, and accept or decline. A test program takes the place of the AI tool; the README says so. **Corrected:** the README said that drafts from a topic and AI voices work. No provider is connected, so both are "planned" now |
| 2 | [Guide](../../../03-content/designing-with-ai.md) |
| 3 | `author-lesson`: files stay the main way for the lessons of this repo; the tools are for lessons made in the Studio. `run-local`: `KIDS_BUILT=1` for offline tests |
| 4 | Below. Demo: `SLOW_MO=200 pnpm --filter admin e2e:stack ai-access.spec` |
| 5 | Done; data model, tech stack and content workflow match the code |
| 6 | **For the user:** M17 needs an AI provider and a monthly limit |
| 7 | Done |

**End-to-end run**

| Suite | Result |
|---|---|
| API | 1,216 of 1,216, in one go, in three different orders |
| Web unit tests | 2,313 of 2,313; first load 139.2 of 150 KB |
| Kids app in the browser | 446 passed, 570 skipped on purpose, 1 failed once: zooming with two fingers. It passed in the run before and 20 of 20 afterwards; the cause was not found |
| Kids app with the real server, also offline | 20 of 20 |
| Studio with the real server | 10 passed, 7 skipped (one screen size only), 1 failed because Windows had locked a file; it passed when repeated |
| Celebration on a slow device | 111 ms once in 21 runs (limit 100), then 10 of 10. The computer was busy with other programs; known since [M15-TB](../m15/m15-tb-studio-tests.md) |

**Fixed on the way**
- The layout check called Nunu's picture missing when the pose changed while other pictures loaded: 20 false alarms on a busy computer. It now waits until all are done, and still reports a picture that is really missing (tried with one).
- The review showed `curriculum.0.subject`; it says "Subject of the goal" now.
- The Studio journey looked at the inbox before the next screen was there.
- The limit tests left the shared daily limit used up, so 39 later tests were refused on GitHub. Here the suite had run in parts, each with its own database, which hid it. The tests clean up now, and [one run in one go](../../../07-engineering/testing-and-refactoring.md#1b-when-tests-run) is part of the way to a pull request.
- **A bug of the attack gate's own fix:** ids were checked for phone numbers, and one random id (UUID) in four looks like one. The Studio gives crayon boxes such ids, so an AI tool could often not propose a change to them. Random ids are allowed now. Found because a test with a random name failed in one of two complete runs.
