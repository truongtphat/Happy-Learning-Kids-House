---
category: engineering
title: "Testing & safe refactoring"
status: decided
updated: 2026-12-26
related:
  - 07-engineering/coding-standards.md
  - 04-architecture/overview.md
---

# Testing & safe refactoring

**Goal:** we can refactor freely to make code cleaner and more reusable, **while existing behavior keeps working exactly as before**. Tests are the safety net that makes this possible.

## 1. Test levels

| Level | What it checks | Tools | Amount |
|---|---|---|---|
| **Unit** | Pure logic: scoring, voice fallback, sync merge, schema validation, mappers | Vitest (TS), xUnit (.NET) | Many, fast |
| **Component** | A component renders and reacts to the user correctly | Vitest + React Testing Library | For every shared/UI component and activity template |
| **Integration** | API endpoints with a real database; offline queue + sync together | `WebApplicationFactory` + Testcontainers (PostgreSQL); Vitest + fake IndexedDB | For every endpoint and critical flow |
| **End-to-end** | Real user journeys in a browser | Playwright (incl. offline mode and slow-network throttling) | A few critical journeys only |

### Must always be covered (critical paths)
1. Lesson flow: open lesson → answer → feedback → stars → completion.
2. **Offline:** play a whole lesson in airplane mode; progress survives a reload.
3. **Sync:** idempotent events, `best_stars = max`, no lost or duplicated progress.
4. **Voice fallback:** chosen voice → same accent → any voice → text.
5. Lesson-pack schema validation (valid passes, invalid is rejected with a clear error).
6. Auth and parent gate: a child can't reach parent-only screens.
7. EN/VI switching: no missing translation keys.

## 1b. When tests run
- **Per feature, not per task.** Build tasks write their tests and run only fast static checks (build, typecheck, lint). When all build tasks of a feature are done, a Haiku **test gate** runs the feature's full test plan (see [execution model](../08-delivery/execution-model.md)).
- **CI** runs every test on every push and PR automatically.
- **Before a push** the `pre-push` hook (`lefthook.yml`) runs the tests of the packages changed since `origin/main` and their dependents (everything when the lockfile or root config changed) and, when `api/` or `global.json` changed, `dotnet build`, so the failures CI would find show up locally first. Skip it only with a reason (`LEFTHOOK=0`).
- **Refactors:** run the affected tests before you start and after you finish (the refactor is the feature).

**The API suite must also pass in one go before a pull request:** `dotnet test --solution api/DreamyLearn.slnx -c Release`, as on GitHub. Its tests share one database. In parts, each with its own database, it is faster, but hides a test that leaves something behind for the next one. A test that changes something for everybody (limits, switches, rights) takes it back when it ends.

## 1c. Video review of e2e runs
At the end of a feature the user reviews recordings instead of reading logs; at the end of a milestone this is [required before the merge](../08-delivery/execution-model.md#end-to-end-run-and-demos-for-the-user). Every run below records a video and a trace per test (desktop and phone) into git-ignored `test-results/`, plus an HTML report in `playwright-report/`. Open it with `pnpm --filter <app> e2e:report`.

| What | Command | Needs |
|---|---|---|
| Kids journeys (offline, lessons, language) | `pnpm --filter kids e2e:review` | nothing (builds and previews the app) |
| Slow demos for the user (from M13: lessons in both scenes, EN and VI, a language lesson for a child with another language, computer and phone); videos in `demo-results/` | `pnpm --filter kids e2e:demo` | nothing (builds and previews the app) |
| Parent area journey (gate, sign-up, child, progress, settings) | `pnpm --filter kids e2e:stack` | local stack running ([run-local](../../.claude/skills/run-local/SKILL.md)) |
| Admin journey (staff sign-in, lessons, new draft, voices, media) | `pnpm --filter admin e2e:stack` | local stack running; `STAFF_EMAIL` and `STAFF_PASSWORD` of a staff account (`create-staff`) |

The journey of a new lesson (`apps/kids/e2e-stack/lesson-journey.spec.ts`) needs both apps of the stack and records author, reviewer, child and parent separately. `SLOW_MO=350` makes stack recordings slow enough to watch.

**The smoothness of the celebration** (`e2e/perf.spec.ts`) is measured in milliseconds, so other tests at the same moment disturb it. If it fails in the full run, repeat it alone: `pnpm --filter kids exec playwright test perf --project=desktop --workers=1 --repeat-each=8`. All eight must pass; one failure alone counts as a real problem.

Specs for the stack live in `apps/<app>/e2e-stack/`; they create their own data (parent e-mail is unique per run, admin drafts a new lesson version). Add a journey for every user-visible feature so it appears in the recordings. Set `PLAYWRIGHT_CHANNEL=msedge` to use the installed Edge instead of Playwright's Chromium.

## 2. How to write tests
- **Test behavior, not implementation.** Assert what the user or caller sees, not private details. Then refactoring doesn't break tests needlessly.
- **One behavior per test**, named as a sentence: `it('keeps the best stars when a lesson is replayed')`.
- **Arrange, act, assert** structure. No logic (loops, ifs) inside tests.
- **Deterministic:** no real time, randomness or network. Inject a clock and use fakes.
- **Shared test helpers** (builders such as `buildLessonPack()`, `buildChildProfile()`) live in a `testing/` folder per app or package and are reused across tests.
- In components, query by role or label text (what a child or screen reader perceives), not by CSS classes.

## 3. Coverage targets
| Area | Target |
|---|---|
| Pure logic (scoring, sync merge, voice resolution, validation) | ~100% of branches |
| Shared packages (`packages/*`) | ≥ 90% lines |
| Feature code overall | ≥ 80% lines |
| E2E | All critical paths above |

Coverage is a guide, not a goal: a meaningful test beats a high number.

## 4. Safe refactoring process

Use this whenever code is moved, renamed, split or extracted into something reusable:

1. **Check the safety net.** Run all tests; they must be green before you start.
2. **Add missing tests first.** If the code you're about to change isn't well tested, write *characterization tests* that lock in its current behavior, and commit them on their own.
3. **Refactor in small steps.** Run the tests after each step. Never mix a refactor with a behavior change or new feature.
4. **Keep the public contract.** The inputs and outputs of a feature's public API (or an API endpoint) don't change during a refactor. If they must change, that's a feature change: update the docs and the decision log.
5. **Run everything again.** Unit, integration, E2E, typecheck, lint and bundle-size checks must all pass.
6. **Separate commits:** `test: lock behavior of X` → `refactor: extract X into packages/ui` → (later, if needed) `feat: ...`.

### When to extract something reusable
- The same logic or UI appears in 2–3 places → extract it to the right shared location (see [coding standards](coding-standards.md#where-reusable-code-lives)).
- Move the existing tests along with it; add tests for every caller variation.
- Replace the old copies one at a time, running the tests after each replacement.

## 5. Definition of done
A change is done only when:
- [ ] New behavior has tests; changed behavior has updated tests.
- [ ] **All existing tests pass**; no test was deleted or weakened just to make CI green.
- [ ] Lint, typecheck and format are clean; the kids-app bundle is within budget.
- [ ] Docs are updated if a decision, contract or format changed.
