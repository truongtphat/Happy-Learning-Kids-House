---
category: delivery
title: "M5-01 Curriculum tag codes (GDPT 2018 and Cambridge Starters)"
status: done
updated: 2026-12-17
related:
  - 03-content/curriculum.md
  - 08-delivery/roadmap-tasks.md
id: M5-01
milestone: M5
feature: M5-FA
type: build
wave: 1
depends_on: []
model: main
owns: [docs/03-content/curriculum-codes.md, docs/README.md]
---

# M5-01 Curriculum tag codes (GDPT 2018 and Cambridge Starters)

## Goal
Replace the `TBD` codes with real ones, so every M5 lesson carries correct `curriculum` tags.

## Steps
1. Read the official sources (Vietnam MOET GDPT 2018 Math grades 1–2 and English; Cambridge English Pre-A1 Starters vocabulary and can-do lists). Do not copy long passages: record code, a short original description (EN and VI) and the source link.
2. Write `docs/03-content/curriculum-codes.md` with one table per framework covering only what Level 1 Language and Math lessons need (letters, sounds, first words; counting 1–10, comparing, number recognition, addition within 10).
3. Add it to `docs/README.md`; link it from `curriculum.md`; log the decision in the decision log.
4. Flag any code you could not verify as `unverified` for the user.

## Done when
Docs check passes and every Level 1 topic in `curriculum.md` maps to at least one code.

## Report
Done. Cambridge codes verified against the 2025 wordlist. GDPT grade 1 math codes are `unverified`: the circular text was unreachable, so the user must check them against Circular 32/2018/TT-BGDĐT.
