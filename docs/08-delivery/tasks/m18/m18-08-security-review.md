---
category: delivery
title: "M18-08 Security review"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
id: M18-08
milestone: M18
feature: M18-REV
type: review
wave: 8
depends_on: [M18-TA]
model: main
owns: [docs/05-policies/]
---

# M18-08 Security review

## Goal
Close M18 without an open finding above low.

## Check, besides the standard review
1. The API still refuses every language outside the list, everywhere a client sends one: account, child, media, voice.
2. Tolerance (M18-07) exists only in the kids app, only drops entries, and cannot let an unchecked value through: validation runs after it.
3. Texts are still shown as text only; the shared setup keeps `escapeValue: false` only because React escapes them.
4. `packages/language` adds no outside dependency that was not there before.
5. A new row in the security log.

## Report

Pass, 2026-12-24. 4/4 scanners clean; no findings.
1. Account, child, media (upload and list) and voice check `SupportedLanguages`; tests refuse `fr` and `VI`.
2. `keepKnownLevels` and `keepKnownFiles` are called only in `load-pack.ts`, before the validation, and only drop entries.
3. No HTML sink in the apps or packages; `escapeValue: false` is set once.
4. No new outside package in the lockfile.
5. Security log updated.
