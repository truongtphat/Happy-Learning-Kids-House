---
category: delivery
title: "Project status (handoff entry point)"
status: living
updated: 2026-12-18
related:
  - 08-delivery/execution-model.md
  - 08-delivery/roadmap-tasks.md
---

# Project status

> **Any agent taking over: read this page, then run**
> `python .claude/skills/orchestrate/scripts/tasks.py ready`
> **and open only the cards it lists.** Process: [execution model](execution-model.md).

## Now
- **Phase:** **M5 content planned (cards in `tasks/m5/`); M3 deploy waits for M3-10.** Earlier: M3 API, accounts, sync, first deploy. M2 is done and merged to `main` (CI green). M3 waves 1–2 are carded in `tasks/m3/` (M3-01, M3-02, M3-04, M3-10, gate M3-TA); later waves are carded when their dependencies exist.
- **Process:** all sub-agents run on Haiku; tests run once per feature at the gates
- **Security:** every milestone ends with a security review task; see `docs/05-policies/security.md`
- **Branch:** `milestone/m5` (M3-11 deploy and M3-12 review still wait on M3-10)

## Milestones
| Milestone | State |
|---|---|
| Planning (docs, decisions, skills, task cards) | ✅ done |
| M0 Foundations | ✅ done 2026-12-15 (16 cards: 10 build, 4 gates, 2 reviews) |
| M1 Visual identity | ✅ done 2026-12-17 (11 cards: 3 art (user), 4 build, 2 gates, 2 reviews) |
| M2 Kids player | ✅ done 2026-12-17 (32 cards; merged to `main` with M1) |
| M3 API, accounts, sync, deploy | 🚧 waves 1–3 built (gates M3-TA, M3-TB green); api-client generated (M3-06) |
| M4 CMS | ✅ done 2026-12-17 (security review and milestone review passed; merge to `main` below) |
| M5 Content | 🚧 automated cards done (waves 1–4, gates M5-TA, M5-TB, e2e M5-15); M5-04 art done (38 of 39 pictures; `question` keeps its emoji); waiting on user: M5-05 review; then M5-06, M5-07, M5-16 |
| M6–M7 | 📝 planned |

## Next steps (in order)
1. Orchestrator: launch M3 wave 1 (`tasks.py ready`: M3-01 on Haiku). **User:** do M3-10 (accounts: Cloudflare, VPS, R2) any time before M3-11.
2. After M3-01: M3-02 and M3-04 (both edit `Program.cs`: merge one line each), then gate M3-TA; then write the wave 3+ cards (M3-03, M3-05 with the full sync algorithm, M3-06…M3-09, M3-14, M3-11).
3. M2 follow-ups still open: native review of the Vietnamese seed text; Nunu pose cutouts (your art) to replace placeholders; a by-hand touch/keyboard drag-match pass; check the CSP `_headers` on the deployed Pages site; the lint warning in `activities/shared/ItemPicture.tsx` (move `itemName` out).

## Waiting on the user
- Approval of this plan.
- Open questions (not blocking M0): [open-questions.md](../01-product/open-questions.md).

## Recent handoff notes
- 2026-12-18: M5-04 art delivered as six sheets, cropped to 38 `content/art/*.webp` (512 px, ≤ 21 KB) and applied: 55 images in 19 lessons; only `question` (lang-letters-04) is still an emoji. Full e2e green after fixing two stale expectations (the first Letters A to E activity is now "Tap the letter you hear", not "letter A"). The family and body pictures are more realistic than the cartoon animals: the user may want them redrawn. Next: M5-05 review, M5-06, M5-07, M5-16.
- 2026-12-18: M5 waves 1–4 done: image picker, art checklist and apply-art script, four polish batches, gates M5-TA and M5-TB, and the e2e that plays every live lesson in EN and VI (it found the missing favicon). Remaining is blocked on you: M5-04 lesson art and M5-05 VI/EN review. After that: M5-06 pack build and smoke, M5-07 security review, M5-16 milestone review.
- 2026-12-17: M5 planned in full ([outline](../03-content/mvp-lesson-outline.md), 17 cards). Order: wave 2 M5-08 image picker and M5-09 art checklist; wave 3 polish batches M5-10…M5-13 and M5-14 apply-art; wave 4 gates M5-TA, M5-TB and M5-15 play-every-lesson e2e; wave 5 your art (M5-04) and review (M5-05); wave 6 pack build and smoke gate; then security review and milestone review. Create branch `milestone/m5` from `main` before starting. English picture words were checked against the 2025 Starters list and eight off-list words replaced.
- 2026-12-17: Rich seed content for tests (branch `feat/m5-rich-seed-content`): 26 lessons (was 6) across Language (letters A–Z, 6 first-word topics, 2 sound lessons) and Math (counting, comparing, adding, taking away), generated once and then hand-editable under `content/seed/`. They deliberately cover every case: all 5 activity templates, 2/3/4 choices, 2–4 drag pairs, 3–5 sequence items, counts 1–10, 3–6 activities per lesson, 1–3 stars, with/without hints, both frameworks; `content/src/seed-coverage.test.ts` guards that. Old curriculum codes were replaced by the new project codes. All VI text is machine-written (`TODO(review-vi)`): native review pending; content is test data and may be rewritten or removed. Topic order was checked against 2026 teaching plans (numbers to 10, then add/subtract within 10); no official change was found. New codes `GDPT-M1-SUB-10` (take away) is not yet in `curriculum-codes.md`.
- 2026-12-17: M5-01 done (curriculum codes). User decisions: GDPT grade 1 math codes stay `unverified`, the user checks them later (content is easy to update or remove). M3-10 (accounts) is parked until the user wants to set up CI/CD and deploy; do not chase it. Next: rich seed content for tests, then merge of `milestone/m4` to `main`.
- 2026-12-17: M4 editor and TTS built and merged (M4-03 editor core, M4-15 and M4-16 template forms, M4-08 TTS service); gate M4-TD checks run by the orchestrator: admin 121 tests, API 220, kids and packages green, build, lint, format, security scan 4/4. Fixed after merge: TTS generator tests had no voices seeded; one validation-path expectation; a duplicate accessible name on the label-mode radio group. TTS only runs against fakes (503 `tts_not_configured`): the real provider and ffmpeg need the user's provider key (a later card). Still to card: M4-06 AI draft, M4-07 review and preview, M4-09 pack build and publish, then M4-11 security review and M4-10 milestone review. Image picker for activity forms is not built (image paths are typed by hand).
- 2026-12-17: M4 admin screens built and merged (M4-12 shell + sign-in, M4-13 lessons, M4-14 voices and media); gate M4-TC checks run by the orchestrator: admin 60 tests, kids 179, build, lint, format, security scan 4/4 green. Fixed after merge: Lessons nav link, one unmocked call in a VersionScreen test. Open: the media list response has no `locale` (add it to the API, then the Locale column); voice error codes `invalid_voice`/`voice_exists`/`not_found` show the generic message; all admin VI strings are unreviewed machine text; the dashboard has its own language switch next to the header one. Next to card: M4-03 editor, M4-08 TTS, M4-06 AI draft, M4-07 review/preview, M4-09 pack build, then M4-11 security review. Not tried by hand yet: sign-in against a real API and the browser UI.
- 2026-12-17: M4 wave 2 built and merged (M4-02 lessons, M4-04 media, M4-05 voices); gate M4-TB checks run by the orchestrator: API 210 tests, format, lint, api-client 4, security scan 4/4 all green. Open: `media_asset` has no `created_at` (list order relies on UUIDv7 ids; add a migration), archiving a version does not clear `CurrentPublishedVersion` (decide in M4-09), media integration tests leave files in `media-data` under the test bin, staff error-code strings belong to the admin app (M4-03 onward). Next: card the admin shell (staff login, routes, client) and M4-03 editor, M4-08 TTS.
- 2026-12-17: M4-01 merged (104 API tests green). The gate-less run found that parent `/auth/refresh` accepted staff refresh tokens: fixed (parent lookups filter `AccountKind.Parent`). M4 wave 2 carded: M4-02 lessons, M4-04 media (local-disk `IMediaStorage`, R2 later), M4-05 voices, gate M4-TB. They all edit `Program.cs` and the generated client: merge one at a time and rerun `pnpm api:generate` after the last. For M4-11: refresh rows lost the parent FK; staff refresh logic duplicates the parent one.
- 2026-12-17: M3-12 prep done: local gate green (lint, format, typecheck, kids 179, content 6, admin 3, API 78, kids JS 123.96 kB), cleanup applied, skill `api-feature` created (`release` waits for M3-11), M4 wave 1 carded (M4-01 staff auth; separate `account` claim so staff and parent tokens never mix). M3-12 stays open until M3-11 (deploy, needs M3-10) and the merge to `main`.
- 2026-12-17: Local run checked by the user. Found that nothing loaded lessons into the API database (catalog empty, sync rejected every event as `unknown_lesson`): added `import-catalog` (`Features/Import`, idempotent, rejects duplicate lesson ids, 2 integration tests; see `infra/README.md`). M3-11 must run it after migrations.
- 2026-12-17: M3-13 security review done (no critical/high; scanners 4/4 clean). Two medium items go to M3-11: keep the API port unpublished (forwarded headers are trusted) and pass `Jwt__SigningKey` + `Cors__AllowedOrigins` in compose; also set `AllowedHosts`. Report: `tasks/m3/m3-13-security-review.md`.
- 2026-12-17: Wave 4 built and gate M3-TC green (unit 58 + integration 18, kids 179, api-client 4, e2e 15 with 6 skipped, kids initial JS 123.96 kB). The gate found `min(uuid)` unsupported in PostgreSQL in the sync lesson lookup (fixed: lowest id picked in memory) and needed `playwright install chromium`. Follow-ups: PIN-set failure shows no message; the global rate limiter (300/min) is shared by all test traffic; M3-11 must add the production API origin to the kids `connect-src` (`public/_headers`) and keep the API port unpublished. Remaining M3: M3-10 (user), M3-11 deploy card + build, M3-13 security review, M3-12 milestone review.
- 2026-12-17: M3-06 merged (4 client tests pass). Regenerate the client with `pnpm api:generate` after any API change (spec generation is a script, not a build step; ApiDescription.Server pinned 10.0.5 because 10.0.16 conflicts with Microsoft.OpenApi 2.7.5). Wave 4 carded: M3-07 → M3-08 (sequence), M3-09 (parallel), gate M3-TC (needs Docker). EN/VI keys for the parent area were added to the locale files up front (VI is machine-translated: native review pending). M3-11 is carded after the user's M3-10.
- 2026-12-17: M3-03 and M3-05 merged. Open for M3-13/M3-09: lesson slug is unique only per level, but sync and the catalog identify lessons by slug (sync picks `Min(Id)`): make slugs globally unique (migration + authoring rule) before content grows; `lesson_progress.updated_at` got EF default `-infinity` in the migration (safe for existing rows).
- 2026-12-17: M3-01, M3-02, M3-04 built on Haiku; gate M3-TA passed after two test-expectation fixes (`refresh_token` table; wrong-key JWT throws `SignatureKeyNotFound`). Open for the M3 security review: JwtBearer pinned 10.0.3 (10.0.16 trips NU1903 GHSA-jhxf-6qff-p2jg); register race returns 500 not 409; login skips the hash for unknown emails (M3-14). Wave 3 cards written: M3-03 → M3-05 → M3-14 in sequence (all edit `Program.cs`), gate M3-TB, then M3-06. M3-07, M3-08, M3-09, M3-11 are carded after M3-TB. User: M3-10 accounts still open.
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
