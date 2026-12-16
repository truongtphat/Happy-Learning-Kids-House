---
category: engineering
title: "Project skills (AI agent workflows)"
status: living
updated: 2026-12-16
related:
  - 07-engineering/coding-standards.md
  - 07-engineering/testing-and-refactoring.md
---

# Project skills

**Skills** are short, reusable workflow guides for AI agents, stored in `.claude/skills/<name>/SKILL.md`. Claude Code loads them automatically; Gemini and Codex are told to read them through `AGENTS.md`. They save tokens and keep work consistent, because an agent follows a short checklist (and runs scripts) instead of re-reading every doc or re-inventing the steps.

## Principles
- **The docs are the source of truth; skills are thin checklists** that link to the docs. Never duplicate doc content in a skill.
- **Mechanical work goes in scripts** that print only problems.
- **Create a skill only after a workflow has been done twice**, has 3+ steps, and will repeat.
- **Skills hold only what agents would otherwise miss.** If agents already do a step well without being told, cut it; add a line only for a mistake that actually happened. Judge by evidence (card reports, review fixes), not by guesswork.
- **Maintain them continuously:** when a doc path, command or rule changes, update the affected skill in the same commit. Review all skills at the end of each milestone (the `skill-upkeep` skill).

## Registry

| Skill | Purpose | Scripts | Added |
|---|---|---|---|
| `project-docs` | Create/update docs, log decisions, close open questions | `scripts/check_docs.py`: validates front-matter, index and links | 2026-12-15 |
| `brand-art` | AI art prompts for Nunu and other brand art, image review checklist, versioning | – | 2026-12-16 |
| `safe-refactor` | Behavior-preserving refactors and extracting reusable code, behind tests | – | 2026-12-15 |
| `project-rules` | Capture a new or changed user rule: topic doc, one line in `AGENTS.md`, decision log, propagate to skills/cards/checks; milestone check | `scripts/check_rules.py`: `AGENTS.md` ≤ 80 lines, referenced paths and skills exist, every skill is in this registry | 2026-12-15 |
| `skill-upkeep` | Spot, create, update and retire skills; milestone review | – | 2026-12-15 |
| `orchestrate` | Main agent: write Haiku-ready cards, run parallel Haiku builders and test gates, diagnose failures, merge, update status | `scripts/tasks.py` (status/ready/set), `scripts/cleanup.py` (milestone cleanup, dry run by default) | 2026-12-15 |
| `security-review` | Secret/dependency scans and policy review at every milestone end | `scripts/security_scan.py`: gitleaks (or fallback pattern scan of files + full history), tracked secret files, pnpm audit, dotnet vulnerable packages | 2026-12-15 |
| `ux-review` | Build or review child UI: responsive phone/iPad/desktop, calm palette, targets, text, navigation, accessibility | `scripts/screens.mjs`: screenshots at 4 widths × EN/VI, prints overflow, clipped text, small targets and text; `pnpm --filter @dreamylearn/ui contrast` | 2026-12-16 |
| `run-task` | Haiku builder: execute one build card, write its tests (not run), pass static checks, report, commit | – | 2026-12-15 |
| `run-tests` | Haiku test runner: run a feature's test gate in order, report results in a fixed table, change no code | – | 2026-12-15 |

## Backlog (create when the code exists)

| Candidate skill | Trigger | Ready at | Likely scripts |
|---|---|---|---|
| `author-lesson` | Write a lesson pack: EN+VI text, curriculum tags, activity template, audio slots | M2 (schema + seed packs) | Validate pack against `lesson-schema`, size budget check |
| `new-activity-template` | Add a lesson activity type: schema, player component, tests, CMS editor | M2 | Scaffold generator |
| `api-feature` | Add a .NET vertical slice: endpoint, records, service, tests, regenerate TS client | M3 | Scaffold + `api-client` regen |
| `ui-component` | Add a reusable component to `packages/ui` with tokens, i18n and tests | M2 | – |
| `i18n-check` | Find missing or unused EN/VI keys | M2 | Key diff script |
| `perf-budget` | Check the bundle size and pack size budgets, and suggest fixes | M2 | Budget report script |
| `release` | Deploy Pages/R2/API through Tunnel, plus a smoke test | M3 | Deploy + smoke scripts |

## Review notes

### 2026-12-16 (M1 milestone review)
Evidence: 4 build-card reports, gates M1-TA/M1-TB, 3 user art cards and the M1-07 visual review.

| Skill | Verdict |
|---|---|
| `ux-review` | Keep. Added `scripts/screens.mjs` (tested: OK on the fixed screens, exit 1 on the old TopBar) because the review had no screenshot tool; it caught the island title clipped to zero width at 375 px. Added a VI diacritics check: Fredoka has no Vietnamese subset, which only showed up in screenshots. |
| `brand-art` | Keep. Used for M1-01…M1-03; every fix list landed in the next version. Added the 2D-background / 3D-character style rule for scene art. |
| `orchestrate` | Keep. Added the full local check commands (`dotnet test` needs `api/DreamyLearn.slnx`; a run from the root failed). |
| `run-task`, `run-tests` | Keep unchanged. All M1 cards merged without fix rounds; reports were complete. |
| `project-docs`, `project-rules`, `security-review`, `safe-refactor`, `skill-upkeep` | Keep unchanged (`safe-refactor` unused in M1). |
| Backlog | `ui-component`, `i18n-check`, `perf-budget`, `author-lesson`, `new-activity-template` stay planned for M2 (M2-18), when their code exists. |

### 2026-12-15 (mid-M0, after M0-01…M0-05)
Evidence: 5 build-card reports and the review-fix commits. Haiku builders did well with `run-task` and `orchestrate`: every report was complete, deviations were reported honestly, no lint rule was disabled, and every card merged after at most one small round of review fixes.

| Skill | Verdict |
|---|---|
| `run-task` | Keep. Added 2 lines for mistakes that happened: a formatter changed `AGENTS.md` outside `owns` (M0-01); an extra rule was added that the card didn't ask for (M0-03). |
| `orchestrate` | Keep. Added: test or remove any behavior the card didn't ask for; card names must pass analyzers (CA1707 broke the M0-02 test name); stop copying card states into `status.md` (its *Now* section went stale). |
| `safe-refactor` | Trimmed to the project-specific points. The generic steps repeated `testing-and-refactoring.md` §4 and are things agents already do well. |
| `project-docs`, `project-rules`, `security-review` | Keep. Their scripts pass and caught real problems (UTF-8, Windows pnpm launch). |
| `run-tests`, `ux-review`, `brand-art` | Not used yet, so no evidence. Unchanged; review again at M0-11. |
| `skill-upkeep` | The milestone review is now evidence-based (keep, add, cut, retire). |
