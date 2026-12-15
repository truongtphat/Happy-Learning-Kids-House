---
name: orchestrate
description: Run DreamyLearn delivery as the main agent. Pick ready task cards, launch parallel sub-agents on cost-optimized models, review their results against acceptance criteria, request fixes, merge, and keep status.md current. Use whenever the user says to start, continue or execute a milestone or task, asks "what's next", or when planning a milestone into task cards.
---

# Orchestrate

Process rules: `docs/08-delivery/execution-model.md` (read it once per session if unsure). Handoff state: `docs/08-delivery/status.md`.

## Loop
1. **Find work:** `python .claude/skills/orchestrate/scripts/tasks.py ready`. Don't read cards you won't launch. Respect any overlap WARNING (run those tasks one after the other).
2. **Launch:** `tasks.py set <ID> in-progress` for every task in the wave and **commit** that (`chore(status): start wave N`), so worktrees branch from it. Then launch all of them in one message (parallel) with the Agent tool with `model` = the card's model (skip `user` cards and tell the user instead), `isolation: "worktree"`, and this prompt:
   > Use the run-task skill (`.claude/skills/run-task/SKILL.md`). Task card: `<path>`. Base branch: `<milestone branch>`.
3. **Review** each finished worker (`tasks.py set <ID> review`; a `BLOCKED:` reply → `set <ID> blocked` and resolve it) (see the execution model's review checklist): read its report, run the acceptance commands yourself in its worktree, and check `git diff <base>...<branch> --stat` stays inside `owns`. Read only the changed files that matter.
4. **Pass:** merge the branch into the milestone branch, run `pnpm install` if lockfiles changed, re-run the quick checks, `tasks.py set <ID> done`.
   **Fail:** `tasks.py set <ID> in-progress` and SendMessage to **the same worker** with numbered, concrete fixes. After 2 failed rounds: fix it yourself, split the card, or relaunch on a stronger model.
5. **Record:** after each wave, update `status.md` (Now, Next steps, one dated handoff note), then commit `chore(status): <wave summary>`.
6. Repeat until `ready` is empty, then run the milestone-review card.

## Planning a milestone
Turn its rows in `docs/08-delivery/roadmap-tasks.md` into cards with `docs/08-delivery/task-template.md`: self-contained, verifiable criteria, no overlapping `owns` within a wave. Link each card in the roadmap table, then run the docs check (`project-docs` skill).

## Cost rules
- Workers get only the card path; the card lists everything they need.
- Prefer `haiku` for mechanical cards and `sonnet` by default; use `opus` only for design-heavy or twice-failed work.
- Don't re-review files that passed; review diffs, not whole files.
