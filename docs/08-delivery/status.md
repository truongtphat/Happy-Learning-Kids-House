---
category: delivery
title: "Project status (handoff entry point)"
status: living
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
  - 08-delivery/roadmap-tasks.md
---

# Project status

> **Any agent taking over: read this page, then run**
> `python .claude/skills/orchestrate/scripts/tasks.py ready`
> **and open only the cards it lists.** Process: [execution model](execution-model.md).

## Now
- **Phase:** **M2 Kids player (offline, no backend)**: all build cards, gates TA–TE, UX review (M2-21) and security review (M2-19) are done. Only the milestone review (M2-18) remains: push, CI, follow-ups, M3 cards, merge to `main` (needs the user's go-ahead for push/merge).
- **Process:** all sub-agents run on Haiku; tests run once per feature at gates M2-TA…M2-TE
- **Security:** every milestone ends with a security review task; see `docs/05-policies/security.md`
- **Branch:** `milestone/m2` (from `main`)

## Milestones
| Milestone | State |
|---|---|
| Planning (docs, decisions, skills, task cards) | ✅ done |
| M0 Foundations | ✅ done 2026-12-15 (16 cards: 10 build, 4 gates, 2 reviews) |
| M1 Visual identity | ✅ done 2026-12-17 (11 cards: 3 art (user), 4 build, 2 gates, 2 reviews) |
| M2 Kids player | 🚧 built and tested; closing (M2-18) |
| M3–M7 | 📝 planned |

## Next steps (in order)
1. M2-18 (main): push `milestone/m2`, confirm CI is green (incl. the new `e2e` job), turn the follow-ups below into cards/backlog, create the M2 skills the work justified, write Haiku-ready M3 cards (`tasks/m3/`), merge to `main`.
2. Follow-ups from M2: native review of the Vietnamese seed text; remove unused `levels.*` and `lesson.prompt` locale keys; Nunu pose cutouts (user art) to replace the placeholders; by-hand touch/keyboard drag-match pass; check `_headers` (CSP) on the deployed Pages site; lint warning in `activities/shared/ItemPicture.tsx` (move `itemName` out).

## Waiting on the user
- Approval of this plan.
- Open questions (not blocking M0): [open-questions.md](../01-product/open-questions.md).

## Recent handoff notes
- 2026-12-17: M2 executed on Haiku in 5 waves; all gates pass (kids 152 tests, 121.58 kB initial JS of 150, e2e 15 pass, dotnet 1 pass, security scan 4/4). Fixed on the way: initial JS hit 150.67 kB after the map screen, so map and island routes are lazy; watermark cover widened to 12%; kids CSP/headers added (`public/_headers`); `screens.mjs` skips sr-only elements and needs `@playwright/test` (pnpm doesn't expose `playwright-core`): copy it into `apps/kids` temporarily and swap the import. Merged agent worktrees were removed with `cleanup.py --apply` (slow on Windows: run it in the background).
- 2026-12-17: M1 closed (M1-07). Visual review fixed the 375 px island title and the VI heading font (Baloo 2 replaces Fredoka). M2 cards written with all EN/VI strings added up front (cards don't own locale files). New: `ux-review/scripts/screens.mjs` for 4-width EN/VI screenshots (needs `playwright-core` in a scratchpad until M2-16 adds Playwright).
- 2026-12-16: M1-03 world map + 5 islands v1 approved. They came out 2D watercolor; the user chose to keep them: backgrounds 2D, characters 3D (decision log; brand-art skill updated). All M1 art done; M1-07 is next.
- 2026-12-16: M1-01 (Nunu v2) and M1-02 (logo, app icon, new PWA icons incl. maskable) approved and merged. Art masters in `docs/02-brand/assets/`; the image tool adds a corner sparkle watermark, so crop or fill it in derived app files.
- 2026-12-16: All M1 build cards, gates and the security review are done. Only the user art cards (M1-01…M1-03) remain before the M1-07 milestone review.
- 2026-12-15: M1 cards written (M0-11 step 5 had been skipped). M1-06 now uses placeholder art and depends on the new M1-09 layout components instead of M1-03 (decision log).
- 2026-12-15: gitleaks installed (winget); this shell's PATH may lack it: prefix `export PATH="$PATH:$(cygpath -u "$LOCALAPPDATA")/Microsoft/WinGet/Packages/Gitleaks.Gitleaks_Microsoft.Winget.Source_8wekyb3d8bbwe"` (Git Bash; `cygpath` is required, the raw Windows path breaks PATH) if the hook says it's missing. Hooks are active again (no more `LEFTHOOK=0`).
- 2026-12-15: Commits currently use `LEFTHOOK=0` because gitleaks isn't installed; run `security_scan.py` before each such commit. `content` package renamed `@dreamylearn/content` (pnpm-audit false positive, see decision log).
- 2026-12-15: Evidence-based skill review after M0-01…05 (see [skills review notes](../07-engineering/skills.md#review-notes)). `run-task`/`orchestrate` got lines for the mistakes seen; `safe-refactor` trimmed; card states no longer copied here.
- 2026-12-15: M0-01/M0-02 merged (Haiku). New rules: milestone cleanup (`cleanup.py`) and the `project-rules` skill. Skill scripts made UTF-8 safe and able to launch pnpm on Windows. Old WIP branches `worktree-agent-a70e…`/`a889…` are superseded; delete them at M0 cleanup.
- 2026-12-15: First wave-1 run (Sonnet) stopped when the session ended; its partial work is saved as WIP commits on branches `worktree-agent-a70e41c9e9a8a1c8a` (M0-01) and `worktree-agent-a88934586f27f7b22` (M0-02, nearly complete). Process switched to Haiku sub-agents + per-feature test gates; all M0 cards rewritten Haiku-ready.
- 2026-12-15: Planning finished. Toolchain on the dev machine: Node 25, pnpm 10.27, .NET SDK 10.0.401, Docker 29, Python 3.12. GitHub remote: `truongtphat/Happy-Learning-Kids-House`.
