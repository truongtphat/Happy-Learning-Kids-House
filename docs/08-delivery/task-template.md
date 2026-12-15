---
category: delivery
title: "Task card template"
status: decided
updated: 2026-12-15
related:
  - 08-delivery/execution-model.md
---

# Task card template

Copy this into `docs/08-delivery/tasks/mN/mN-XX-short-name.md`. A worker must be able to finish the task by reading **only this card** and the files listed under *Context*.

````markdown
---
category: delivery
title: "MN-XX Short task name"
status: todo
updated: YYYY-MM-DD
related:
  - 08-delivery/roadmap-tasks.md
id: MN-XX
milestone: MN
wave: 1
depends_on: []
model: sonnet
owns: [path/one/, path/two.ts]
---

# MN-XX Short task name

## Goal
One or two sentences: what exists when this is done, and why.

## Context (read only these)
- `docs/...md` §section: why it matters for this task
- `path/to/existing/file.ts`: pattern to follow

## Steps
1. Concrete step.
2. Concrete step.

## Acceptance criteria
- [ ] `command to run` → expected result
- [ ] Observable behavior or file that must exist

## Out of scope
- Things the worker must not do (belong to other cards).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
````

## Rules for writing cards
- **Self-contained:** include versions, file paths, names and commands. Don't say "see the docs" without a section.
- **Verifiable:** every acceptance criterion is a command or a concrete observable fact.
- **Small:** about 1–3 hours of human work. Split anything bigger.
- **Non-overlapping `owns`** with other cards in the same wave.
