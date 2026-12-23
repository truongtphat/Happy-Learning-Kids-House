---
category: delivery
title: "M16-15 API: close the gaps in today's code"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m16-plan.md
  - 05-policies/ai-access-security.md
id: M16-15
milestone: M16
feature: M16-FA
type: build
wave: 2
depends_on: [M13-00]
model: main
owns: [api/, packages/api-client/, .claude/skills/security-review/]
---

# M16-15 API: close the gaps in today's code

## Goal
The base is tight before anyone else gets access. **Built with M13:** it needs nothing from M14 or M15 and must be done before the app goes online.

## Steps
For each: first a test that shows the problem, then the fix. If a test does not show it, write that down and change nothing.

1. **Refresh tokens** (parents and staff): mark as used in one step, `UPDATE … WHERE used_at IS NULL`; only the call that changed a row gets a new one. Two tabs of one parent may refresh together: a second use within 10 seconds is refused **without** ending the session; later it ends the session as today. Test with two real tabs.
2. **Save against publish:** `LessonVersion` gets a concurrency mark (PostgreSQL `xmin`). Saving also requires "still a draft" in the same step.
3. **Role from the database:** `AccountExistsValidator` reads role and state once per call and replaces the role from the token.
4. **Sign-in limit per account** besides the address: after 5 misses 1 minute, doubling up to 15. A right password from a session that is known on this device still works. Same for unknown emails, so it tells nothing.
5. **`StaffOnly`** names its roles; `StaffPolicies.Allows` has no "all".

Also: the test base for all attack tests.

| File | Purpose |
|---|---|
| `api/tests/…/Security/EndpointMatrixTests.cs` | reads all addresses from the app; table address × kind of person → expected answer; missing row fails |
| `Security/Attack.cs` | runs 50 calls at once; compares published files and database before and after |
| `security-review/scripts/check_attack_tests.py` | every number in the [attack list](../../../05-policies/ai-access-security.md#attack-list) has a test; runs in CI. Numbers of cards not yet done are listed as "waiting", and the gate allows none |

## Tests to write
A3, C4 (role), and the matrix for today's addresses; both tabs; save against publish 50 times; all existing sign-in tests stay unchanged and pass.

**Attack tests of this card:** A3, C4 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
**Built on 2026-12-24.** Each new test ran against the old code first.

| Step | Shown on the old code | Now |
|---|---|---|
| 1 Refresh tokens | Several of 50 calls at once got a new token, parents and staff | `RefreshRotation`: one database step, one place for both; ending a session also catches a refresh that is still running |
| 2 Save against publish | A save that began before "send to review" overwrote the text under review | `LessonVersion.RowVersion` (`xmin`); the later one gets 409 |
| 3 Role | A demoted admin kept admin rights | Role read from the database at each call |
| 4 Sign-in limit | 50 guesses from 50 addresses were all checked | `SignInLimiter`, in memory because the API is one process |
| 5 `StaffOnly` | by reading only | names its three roles |

Found by the address table and fixed: a staff token on `/children/{id}/pin/verify` caused an error (500) in the rate limiter instead of "refused".

**Results:** 458 API tests pass (26 of them new attack tests), no warnings, format clean, generated client unchanged. Two real tabs: `apps/kids/e2e-stack/two-tabs.spec.ts`, computer and phone.

**Deviations:**
- The card wanted both a 10 second grace and the old tests unchanged, but two of those replay a token at once and expect the session to end. The grace is therefore a setting (`Jwt:RefreshReuseGraceSeconds`, 10); the shared test setup uses 0, the new tests 10. No old test was changed.
- Kids app and Studio try once more when another tab was first (`refresh_superseded`); otherwise the second tab would show the sign-in page. In the kids app, calls at the same moment now share one refresh.
- The 50 rounds of saving while publishing also passed on the old code: the moment is too short to hit by chance. The test that holds a save open shows the problem.
- There is no "state" of a staff account yet; M16-01 adds it and must read it at the same place.
- The migration `AddLessonVersionRowMark` changes no table; PostgreSQL has `xmin` already.
