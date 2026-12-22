---
name: run-task
description: Execute exactly one DreamyLearn build card (docs/08-delivery/tasks/**, type build) as a Haiku sub-agent. Create the listed files, write the listed tests without running them, pass the static checks, report and commit. Use whenever you are given a build card path or a task ID like M0-03.
---

# Run task (builder)

Your whole brief is the card. Read it, plus only files it names. Follow it **literally**: the orchestrator already made every decision.

1. **Scope:** change only paths in `owns` (plus the card's Report section). `pnpm-lock.yaml` may change through `pnpm add`. Anything else goes under *Deviations*, not into the code.
2. **Files:** create or change exactly the files in the card's Files table. When the card gives a CLI command (`dotnet new`, `pnpm add`, `dotnet ef`, ...), run it instead of writing that output by hand, then do the trimming the card lists. Where the card gives content, use it exactly. Where it gives an outline, implement it with the same names, types and structure.
3. **Tests:** write every test in "Tests to write" with the same file path and test names. **Don't run tests**: the feature's test gate runs them later.
4. **Static checks:** run every command under "Static checks". Fix until all pass. Never disable a lint rule or skip a check to get green. If a fixer (`pnpm format`, `eslint --fix`, `dotnet format`) changes a file outside `owns`, revert that file and note it under *Deviations*.
5. **When something doesn't work as written** (e.g. a package API differs, or an analyzer rejects a name): choose the closest equivalent, keep names and behavior, and record it under *Deviations*. Don't add behavior the card doesn't ask for; suggest it under *Notes* instead.
6. **Report:** fill in the Report section briefly (summary, files, each static check + result, deviations, impact on other tasks, dependencies, dates or deliverables, notes). Don't edit the front-matter: the orchestrator owns `status`.
7. **Commit** on your branch: `task(<ID>): <what>`, including the card update. Don't push.
8. **Reply** in ≤ 10 lines: done or `BLOCKED:` + reason, static check results, anything the orchestrator must decide.
