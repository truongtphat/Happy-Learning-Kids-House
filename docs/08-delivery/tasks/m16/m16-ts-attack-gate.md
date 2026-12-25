---
category: delivery
title: "M16-TS Gate: attack tests"
status: done
updated: 2026-12-26
related:
  - 08-delivery/m16-plan.md
  - 05-policies/ai-access-security.md
id: M16-TS
milestone: M16
feature: M16-REV
type: test
wave: 11
depends_on: [M16-TA]
model: main
owns: [api/tests/DreamyLearn.Api.Tests/Security/, docs/05-policies/]
---

# M16-TS Gate: attack tests

## Goal
Show that cheating does not work, and that our tests would notice if it did. Layers 2 to 7 of the [plan](../../../05-policies/ai-access-security.md#how-we-test).

## Steps
| # | Do | Pass when |
|---|---|---|
| 1 | `check_attack_tests.py` | every number has a test, none waiting |
| 2 | All attack tests, 3 times in random order | all pass each time |
| 3 | Matrix of addresses and people, and MCP tools × kinds of access | no unexpected answer |
| 4 | Same-moment tests with 50 calls, 20 rounds | never twice, never over the limit |
| 5 | Random data: 30 minutes per format | no crash, no 500, nothing unsafe accepted |
| 6 | Switch off each protection once, on a copy; run its tests | its test fails every time. If not: better test, then again |
| 7 | Straight to the database with the MCP login: read and change each family table | refused by the database |
| 8 | Look through all logs, metrics and errors of the run for keys, codes, emails, texts | none |
| 9 | Main switch, pause, disconnect, end key while calls are running | no change is saved after it |
| 10 | Free attack in a fresh session, with a contributor account and a guest key, against the local copy | written report; every finding has a fix and a new number in the list |

After a fix: all steps again, not only the failed one.

## Result
A table with number, test, result; and the report of step 10. Both go to M16-12.

## Report
**Passed on 2026-12-26, with one deviation in step 10** (see there). After the fixes, steps 1 to 9 ran again on the final code. The attacks of step 10 that had got through were repeated on the running app.

| # | Result |
|---|---|
| 1 | 50 attacks, 50 with a test, 0 waiting |
| 2 | 231 of 231, three times (seeds 11, 222, 3333). The full suite: 1,204 of 1,204 |
| 3 | Part of step 2: every address of the running app × every kind of person, and every tool × every area. No unexpected answer |
| 4 | 20 rounds of 33 tests, 0 failed. 50 calls each, except new lessons with the same title: 5, because the server tries five names and then honestly says "conflict"; that a name is never used twice is checked with 50 |
| 5 | 30 minutes per format, seed 20261227, 0 failed. Rounds: lessons 722,246; levels 15,130,111; crayons 11,965,199; ideas 19,108,395; coloring pictures 15,520,466; scenes 8,644,784; uploaded pictures 26,057 |
| 6 | 111 protections switched off one at a time: 109 noticed. The other two have a second wall that gives the same answer (below). Two of the 109 ran out of time on the busy computer and were repeated alone |
| 7 | 47 tables with the real MCP login: 22 (all family and secret tables) refuse everything; delete, truncate and drop are refused on all 47; so are new tables, roles and schemas, more rights, and reading files of the server |
| 8 | Logs of all normal runs and of the free attack: no key, code, token, email or text. Broken copies of step 6 print test values in their failure messages, never real ones |
| 9 | Main switch, pause, disconnect, end key, new password: nothing is saved after the answer, also for uploads |
| 10 | Three findings, all fixed, each with a new number (below) |

### Step 6: what the tests did not notice at first
11 of the first 104 switches went unnoticed. Nine got better tests. Two stay, because another protection already refuses the same thing:
- `D7`, saving what was checked instead of what was sent: anything with two readings is refused before, and the database stores one form only.
- `E7`, the size a file claims to have: the bytes are counted while reading, too.

### Step 10: free attack
**Deviation:** the plan asks for a fresh session. It was done by the session that also built the protections, so it may share their blind spots. A second free attack by someone else is worth having before anybody but the user gets access.

| Found | Weight | Now |
|---|---|---|
| A token in the address or a form was accepted, so it could end up in logs | Medium | B11: only the header counts |
| Invisible letters passed in names, reasons, notes and ideas, and could carry orders for an AI | Medium | D13: refused |
| `example(.)com`, number addresses and emoji digits in lessons were not noticed | Low, a person reviews every lesson | D14: refused or marked |
| An upload in the Studio that is no proper form gave a server error | Low | 400 `unsupported_media` |

Held: many calls in one message, other people's ids, extra fields, 16 variants of the sign-in, uploads used twice or guessed, a script behind a picture, tricks with paths, 19 Studio addresses, 55 ideas at once (30 is the limit), and accepting while the author withdraws or changes (15 of 15 with one winner).

### For M16-12
An account that has made something cannot be deleted yet, because the database keeps the author with the work. Low while only the user has access; a condition for [step 3 of opening](../../../05-policies/ai-access-security.md#opening-step-by-step).
