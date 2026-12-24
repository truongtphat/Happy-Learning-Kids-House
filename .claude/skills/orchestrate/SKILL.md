---
name: orchestrate
description: Run DreamyLearn delivery as the main agent. Write Haiku-ready cards, launch parallel Haiku sub-agents (builders and test runners), review diffs, diagnose test-gate failures into exact fixes, merge, and keep status.md current. Use whenever the user says to start, continue or execute a milestone or task, asks "what's next", or when planning a milestone into cards.
---

# Orchestrate

Process: `docs/08-delivery/execution-model.md`. Handoff state: `docs/08-delivery/status.md`. **All sub-agents run on Haiku** (`model: "haiku"`). Cards with `model: main` are yours; `user` cards go to the user.

## Before and during execution
- **New milestone or plan:** define all of it and get the user's approval before launching any card ([what a plan needs](../../../docs/08-delivery/execution-model.md#planning-before-execution)).
- **Something changed:** if it affects any remaining task, dependency, timeline or deliverable, launch nothing new until the whole affected plan is updated ([steps](../../../docs/08-delivery/execution-model.md#when-the-plan-changes-during-execution)). Otherwise adjust the card and continue.

## Loop
1. **Find work:** `python .claude/skills/orchestrate/scripts/tasks.py ready`. Respect overlap warnings.
2. **Launch:** `tasks.py set <ID> in-progress` for each card to start, **commit** (`chore(status): start <IDs>`), then launch them all in one message with the Agent tool: `model: "haiku"`, `isolation: "worktree"`, prompt:
   > Use the `run-task` skill (build cards) / `run-tests` skill (test cards): `.claude/skills/<skill>/SKILL.md`. Card: `<path>`. Base branch: `<milestone branch>`. Commit on your worktree branch; don't push.
3. **Review a build card:** `set <ID> review`; read the report, and check its deviations and notes for impact on the remaining plan; `git diff <base>...<branch> --stat` stays inside `owns`; spot-check the main files against the card. Any behavior the card didn't ask for gets a test or is removed. Pass → merge into the milestone branch, `pnpm install` if lockfiles changed, `set <ID> done`. Fail → SendMessage the same sub-agent numbered, exact fixes (file, what to change).
4. **Test gate:** runs only when all of its feature's build cards are `done`. `ALL PASS` → merge the report, `set <ID> done`. Failures → you diagnose (read the failing code), then send **exact** fix instructions to a Haiku builder (the original via SendMessage, or a new fix card), merge the fix, and rerun the gate.
5. **Escalate:** if Haiku fails the same fix twice, make the fix yourself.
6. **Record:** card states live only in the cards (`tasks.py`); don't copy them into `status.md`. After each round, update `status.md` (phase, next steps, one dated handoff note) whenever they changed, and commit `chore(status): …`.
7. When all gates pass: do the `main` review cards (security review, then milestone review). The milestone review includes the full end-to-end run with recorded demos, and **stops for the user's review before the merge** ([rule](../../../docs/08-delivery/execution-model.md#end-to-end-run-and-demos-for-the-user)), and the README pass ([rule](../../../docs/07-engineering/readme-maintenance.md)). Every milestone review card you write lists both.

## Writing cards (Haiku-ready)
Use `docs/08-delivery/task-template.md`. Group the milestone's build cards into features, and add one test gate per feature. Scaffolding, dependencies, migrations and generated code use the framework CLI (exact command in the card, see coding standards §8). Every build card has exact files, exact content or a code outline, exact commands with expected results, and exact tests to write (≤ ~8 files / ~300 lines). Names in cards must pass the analyzers (C#: no underscores in member names, CA1707). Every gate lists commands with "pass when" conditions. Link cards in the roadmap, then run the docs check.

## Cost rules
Sub-agents get only the card path. Review diffs, not whole files. Don't rerun static checks a report already shows as passing unless something looks off.
Full local check: `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build`, then `dotnet test --solution api/DreamyLearn.slnx` (dotnet needs the solution path).
Never pipe a gating command (security scan, docs check, tests) into `tail`/`head` inside an `&&` chain: the pipe hides its exit code. Run it on its own, or use `set -o pipefail`.
`cleanup.py --apply` is slow on Windows (deletes each worktree's `node_modules`): run it in the background. After a failing gate is fixed, rerun the gate and merge its new report (`-X theirs` on the card file) before `done`. Before fixing across cards, check which card `owns` the shared file (e.g. `routes.tsx`) and wait for it to merge.
Repo-wide find/replace must exclude `.claude/worktrees/` (agent copies). In Git Bash, set `MSYS_NO_PATHCONV=1` before git commands with `<ref>:<path>` arguments.
