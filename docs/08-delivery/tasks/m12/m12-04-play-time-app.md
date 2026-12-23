---
category: delivery
title: "M12-04 Kids: count time per device, keep offline days, all new texts"
status: done
updated: 2026-12-23
related:
  - 08-delivery/m12-plan.md
  - 08-delivery/roadmap-tasks.md
id: M12-04
milestone: M12
feature: M12-FB
type: build
wave: 5
depends_on: [M12-TA]
model: main
owns: [apps/kids/src/features/daily-play/, apps/kids/src/features/sync/, apps/kids/src/features/time-limit/, apps/kids/src/features/progress/clear-account-data.ts, apps/kids/src/locales/]
---

# M12-04 Kids: count time per device, keep offline days, all new texts

## Goal
No minute gets lost, and the daily limit counts all of the child's devices.

**Today:** the device keeps only the current day. When the date changes before a sync, that day's unsent time is gone.

## Files
| File | Change |
|---|---|
| `daily-play/play-days.ts` (new, pure) | `{ sourceId, days: [{ date, seconds }] }`: add seconds, prune, choose what to send. Replaces `daily-play.ts` |
| `daily-play/daily-play-storage.ts` | One entry `dreamylearn.playDays.<childId>`. The random `sourceId` lives in the same entry, so both are lost or kept together |
| `time-limit/played-elsewhere.ts` (new) | Stores `{ date, seconds }` from the last sync; another date counts as 0 |
| `time-limit/time-up.ts` | Limit compares this device plus elsewhere |
| `sync/run-sync.ts`, `sync-request.ts` | Send `playTime`, store `playedElsewhere` |
| `progress/clear-account-data.ts` | Clears both new entries (and still the old one) |
| `locales/en.json`, `vi.json` | All [new texts](../../m12-plan.md#new-texts); `settings.timeLimitHelp` changes |

## Rules
- After a successful sync, earlier days are removed when their seconds have not grown since they were sent. Today stays. At most the latest 31 days are kept.
- Offline, the limit uses this device plus the last known total. It never waits for the network and never ends a lesson midway.
- One `sourceId` per child, so it never shows that two children use the same device.

## Tests to write
| Test file | Asserts |
|---|---|
| `play-days.test.ts` | new day keeps the old one; pruning; time added during a sync is not lost; 31 days; damaged entry starts fresh |
| `time-up.test.ts` | 20 + 15 minutes reaches a limit of 30; yesterday's total does not count; no storage means not up |
| `run-sync.test.ts` | offline Saturday arrives on Sunday; failed sync keeps the days; linked device too |
| `clear-account-data.test.ts` | both entries are gone |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Out of scope
A counter or warning shown to the child.

## Report

Done 2026-12-23. The tests of the four changed features pass (68); typecheck, lint and format are clean.

- One text more than the approved list: the button "Leave" / "Thoát" of the question "Leave without saving?" (`paths.leave`).
- Edit, Delete, Save and Cancel reuse the texts of the Children tab.
