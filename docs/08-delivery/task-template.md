---
category: delivery
title: "Task card templates (build + test gate)"
status: decided
updated: 2026-12-24
related:
  - 08-delivery/execution-model.md
---

# Task card templates

Cards live in `docs/08-delivery/tasks/mN/`. They are executed by **Haiku** sub-agents, so they must follow the "Haiku-ready" rules in the [execution model](execution-model.md): exact files, exact content or code outline, exact commands, exact tests, small scope.

## Build card: `mN-XX-short-name.md`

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
feature: MN-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [path/one/, path/two.ts]
---

# MN-XX Short task name

## Goal
One or two sentences.

## Files
| File | Purpose |
|---|---|
| `path/file.ts` | what it does |

## Steps
1. Exact step, with full content or a code outline for anything non-trivial. For scaffolding, dependencies, migrations and generated code, give the exact CLI command (pinned version, non-interactive flags) and what to delete or rename afterwards ([rule](07-engineering/coding-standards.md#8-use-the-framework-cli-for-mechanical-work)); do not ask for hand-written boilerplate.

## Tests to write (don't run; the feature's test gate runs them)
| Test file | Test name | Asserts |
|---|---|---|

## Static checks (run these, all must pass)
- `command` → expected result
- Always include, for any card that changes code or config: `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Technical docs
- Which document changes with this card ([table](07-engineering/technical-documentation.md#when-you-change-this-update-that)), or "none".

## Out of scope
- ...

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Impact on other tasks, dependencies, dates or deliverables:** (none, or what)
- **Notes for the next agent:**
````

## Test gate card: `mN-tX-feature-name-tests.md`

````markdown
---
(same front-matter, with) id: MN-TA · feature: MN-FA · type: test · depends_on: [all build cards of the feature] · model: haiku · owns: []
---

# MN-TA Feature A tests

## Preconditions
- Things that must be true before running (e.g. Docker Desktop running).

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |

## Report (fill in exactly this table, then the failure details)
| # | Result (PASS/FAIL) | Notes |
|---|---|---|

**Failure details:** for each FAIL, paste the first ~30 relevant lines of output (redact any secret-looking value).
````

Test runners **never change code**: they only run and report. The orchestrator diagnoses failures and assigns fixes.
