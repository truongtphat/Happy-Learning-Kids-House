---
name: project-rules
description: Capture and maintain DreamyLearn project rules. Use whenever the user states a new rule, policy, preference or constraint for how the project is built or run ("should", "must", "always", "never", "don't"), changes or removes an existing rule, or asks whether the rules are up to date. Also run at every milestone review.
---

# Project rules

**Where rules live:** the full rule goes in its topic doc under `docs/`; a **one-line summary + link** goes in `AGENTS.md`, which is auto-loaded for every agent (Claude via `CLAUDE.md`; Gemini and Codex read it directly). This skill keeps the two in sync. It never holds the rules itself.

## New or changed rule
1. **Check conflicts:** search `AGENTS.md` and `docs/06-decisions/decision-log.md`. If the new rule contradicts an earlier decision, ask the user which one wins before writing anything.
2. **Topic doc:** write the full rule (what, why, how to apply) in the right doc, or a new one (use the `project-docs` skill).
3. **AGENTS.md:** add or update **one line** in the right section, linking the doc. Keep it short: it costs tokens in every session.
4. **Decision log:** add a dated row (decision, why, link).
5. **Propagate:** update everything the rule affects:
   - skills that apply it (`.claude/skills/*/SKILL.md`)
   - card templates and **not-yet-started** cards of the current milestone
   - automation, wherever a check can enforce it (lint rule, test gate row, git hook, CI job, script). An automated rule beats a written one.
6. **Verify:** `python .claude/skills/project-rules/scripts/check_rules.py` and `python .claude/skills/project-docs/scripts/check_docs.py` both print `OK`.
7. **Tell the user** in 2–4 lines what changed and where.

## Milestone review
Run `check_rules.py`. Then compare the decision-log rows added this milestone with `AGENTS.md`: every rule-type decision has its one-liner, and no line describes something that no longer holds. Remove or update stale lines.
