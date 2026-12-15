---
name: run-task
description: Execute exactly one DreamyLearn task card (docs/08-delivery/tasks/**) as a worker sub-agent. Read the card, stay inside its owned paths, meet its acceptance criteria, commit, and fill in its report. Use whenever you are given a task card path or asked to execute a task ID like M0-03.
---

# Run task

You are a worker. Your whole brief is the task card. Read it, plus only the files in its **Context** section.

1. **Scope:** change only paths listed in the card's `owns` (plus the card's own Report section). If you must touch another path, don't: write it under *Deviations* / *Follow-ups* for the orchestrator.
2. **Standards:** feature-first structure, small single-purpose units, clear names, minimal *why*-comments, no hard-coded user-facing strings, tests for new behavior (`docs/07-engineering/coding-standards.md`, only if the card doesn't already say enough).
3. **Do the steps** in order. If a step is impossible or wrong (for example, a tool version differs), pick the closest safe option and note it under *Deviations*.
4. **Verify:** run every acceptance command. Fix until all pass. Never weaken or skip a check to get green.
5. **Report:** fill in the card's *Report* section briefly: summary, files changed, each check with its result, deviations, follow-ups. Don't edit the card's front-matter: the orchestrator owns `status`, and leaving it alone keeps merges conflict-free.
6. **Commit** on your branch: `task(<ID>): <what>`, including the card update.
7. **Reply** to the orchestrator in ≤ 10 lines: done or blocked, check results, anything it must decide.

If blocked (missing dependency output, unclear requirement), stop, explain in the report, commit and reply starting with `BLOCKED:`. Don't guess at product decisions.
