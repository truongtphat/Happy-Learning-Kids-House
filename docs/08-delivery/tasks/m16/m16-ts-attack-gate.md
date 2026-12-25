---
category: delivery
title: "M16-TS Gate: attack tests"
status: in-progress
updated: 2026-12-25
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
