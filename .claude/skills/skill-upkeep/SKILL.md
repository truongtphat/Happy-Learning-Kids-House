---
name: skill-upkeep
description: Maintain DreamyLearn's project skills in .claude/skills: spot repeated workflows worth packaging, create new skills, and update or retire existing ones when docs or code change. Use at the end of a milestone, after doing the same multi-step task a second time, when a skill's steps no longer match the repo, or when the user asks about skills.
---

# Skill upkeep

The registry, the backlog of candidate skills and the rules are in `docs/07-engineering/skills.md`. Read it first.

## Token-saving rules for every skill
- **Thin:** `SKILL.md` ≲ 40 lines of steps. Link to the docs as the source of truth; never copy their content.
- **Scripts for mechanical work:** checks, generators and validators go in `scripts/` and print only problems, so running them costs few tokens.
- **Precise description:** what it does plus when to use it, in 1–2 sentences. Every description is loaded in every session, so keep it short.
- **One workflow per skill**, and no skill for something done only once.

## When to create a skill
A workflow qualifies when it has **been done twice**, has **3+ steps** or rules that are easy to forget, and will **repeat** during development. Check the backlog in `skills.md` first.

## Creating or updating
1. Write or edit `.claude/skills/<name>/SKILL.md` (front-matter `name` and `description`; imperative steps).
2. Test any script on one good and one broken input.
3. Update the registry table and backlog in `docs/07-engineering/skills.md` (follow the `project-docs` skill).
4. If a skill references a doc path or command that changed, fix the skill in the same commit as the change.

## Milestone review
At the end of each milestone, judge each skill **by evidence**: card reports, review-fix commits and handoff notes.
- **Keep** steps that prevented or would have prevented a real mistake; **add** one line for each new mistake that repeated or cost a review round.
- **Cut** steps that agents get right without being told (general good practice, or text a linked doc already says). Retire a skill that adds nothing over `AGENTS.md` + its docs.
- No evidence yet (skill unused) → keep it unchanged, and say so.
- Check it's still accurate, promote backlog items that are now ready, and record the verdicts under *Review notes* in `skills.md`.
