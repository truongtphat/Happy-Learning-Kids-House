---
category: delivery
title: "M15-14 Milestone review"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-14
milestone: M15
feature: M15-REV
type: review
wave: 11
depends_on: [M15-13]
model: main
owns: []
---

# M15-14 Milestone review

## Goal
Close M15.

## Steps
1. You make one scene alone, without help. What you ask or miss becomes a fix or a note.
2. README pass with a recording of the editor.
3. Short guide `docs/03-content/making-scenes.md`: sizes, prompts, places, checks.
4. Skills and project-rules check; the scene steps in `brand-art` point to the Studio.
5. **Full end-to-end run and demos** of everything new, then stop for the user's review ([rule](../../execution-model.md#end-to-end-run-and-demos-for-the-user)).
6. Cleanup. Data model and format docs match the code.
7. Check the [M16 plan](../../m16-plan.md) against the code, and update it before it starts.
8. Update `status.md`; after the approval, pull request to `main`.

## Report
2026-12-25, merged on the user's [standing approval](../../../06-decisions/decision-log.md).
- **Step 1 is open:** the user makes a scene alone after the merge; what they miss becomes a fix.
- README with a clip of the editor; [guide](../../../03-content/making-scenes.md) written; `brand-art` points to the Studio.
- End-to-end runs: [M15-TB](m15-tb-studio-tests.md). Demo: `SLOW_MO=200 pnpm --filter admin e2e:stack scenes.spec`.
- The M16 plan was compared with the code and still fits.
- The four new themes wait for their pictures ([M15-12](m15-12-templates.md)).
