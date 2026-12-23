---
category: delivery
title: "M16-15 API: close the gaps in today's code"
status: todo
updated: 2026-12-23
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
