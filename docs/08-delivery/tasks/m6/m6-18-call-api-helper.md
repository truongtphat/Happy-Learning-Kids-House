---
category: delivery
title: "M6-18 Share the parent API call helper"
status: in-progress
updated: 2026-12-20
related:
  - 08-delivery/roadmap-tasks.md
id: M6-18
milestone: M6
feature: M6-FB
type: build
wave: 4
depends_on: [M6-TA]
model: haiku
owns: [apps/kids/src/features/parent/call-api.ts, apps/kids/src/features/parent/call-api.test.ts, apps/kids/src/features/parent/children-api.ts]
---

# M6-18 Share the parent API call helper

## Goal
`children-api.ts` has a private `run` helper that turns an API reply into a `CallResult` with an i18n error key. The dashboard (M6-01) and settings (M6-03) need the same helper, so it moves to its own file first. No behavior change ([refactor rule](../../../../AGENTS.md)).

## Files
| File | Purpose |
|---|---|
| `features/parent/call-api.ts` | exports `CallResult<T>` and `callApi` (the current `run`, same body, same default namespace `'children'`) |
| `features/parent/children-api.ts` | imports `callApi` and `CallResult` from `./call-api`; keeps `export type { CallResult }` so existing imports of `CallResult` from `./children-api` keep working; every `run(` becomes `callApi(` |

## Steps
1. Cut the `CallResult`, `ApiReply`, `NETWORK_STATUS` and `run` definitions from `children-api.ts` into `call-api.ts`; rename `run` to `callApi`; export `CallResult` and `callApi` only.
2. Update `children-api.ts` as in the table. Do not change any function signature or behavior.

## Tests to write (don't run; gate M6-TB runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `call-api.test.ts` | `returnsDataOnOk` | `{ response: new Response(null, {status: 200}), data: {a: 1} }` gives `{ ok: true, data: {a: 1} }` |
| | `mapsProblemCodesToKeys` | status 400 with error `{ errors: ['invalid_nickname'] }` (copy the shape `readProblemCodes` reads, see `shared/api/problem.ts`) gives `errorKey: 'children.errors.invalid_nickname'` |
| | `mapsThrownCallsToNetworkKey` | a call that throws gives `{ ok: false, status: 0, errorKey: 'account.errors.network' }` |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids exec vitest run src/features/parent` → all pass (the existing parent tests prove nothing changed)
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
New endpoints, new error codes.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
