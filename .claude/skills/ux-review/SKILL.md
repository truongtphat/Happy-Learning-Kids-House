---
name: ux-review
description: Review or build DreamyLearn child-facing UI for clarity, responsiveness (phone, iPad, desktop), calm colors and accessibility. Use whenever a task creates or changes screens, components, layouts, colors, buttons, text or navigation, when reviewing a UI task card's result, or when the user mentions UX, UI, design, colors, mobile, iPad or eye strain.
---

# UX review

Rules: `docs/02-brand/ux-ui-guidelines.md` (§8 is the checklist) and `docs/02-brand/color-and-eye-comfort.md` (palette tokens and rules). Read §8 and the palette tables; open the other sections only for a failing item.

## When building UI
- Use only palette tokens from `packages/ui` (`paper`, `card`, `ink`, `primary`, `reward`, `success`, `retry`, island markers); never raw hex values. Only crayon colors from the Art corner file are painted as they are.
- One `primary` action per screen, at the bottom; one way back, always top-left (Back, or Map on an island). Background art only on welcome, map, island and lesson end, and as a calm scene around the plain lesson card: still while the child thinks, about 4 s of movement after a right answer, off with reduced motion.
- Child targets ≥ 56 px (choices ≥ 96 px); body text ≥ 20 px; icon + short label + audio.
- Build tablet-first, then check phone and desktop widths and both orientations.

## When reviewing
1. Run the UI at phone (375), tablet (820 portrait + 1180 landscape) and desktop (1366) widths, in EN and VI: start `pnpm --filter kids dev`, then `node .claude/skills/ux-review/scripts/screens.mjs <url> <scratchpad>/shots [path ...]`. It prints only overflow, clipped text, targets < 56 px and text < 20 px; then look at the screenshots. The repo has `@playwright/test` (not `playwright-core`, which pnpm doesn't expose): copy the script into `apps/kids` as a temporary file with `from 'playwright-core'` changed to `from '@playwright/test'`, run it there and delete it; it drives the installed Edge. In Git Bash, prefix `MSYS_NO_PATHCONV=1` when passing paths.
   - In VI, check that diacritics (ữ, ế, ể) render in the same font as the rest of the word; a fallback glyph means the font lacks the Vietnamese subset.
2. Go through the §8 checklist. Report only failures, each with file, element and fix.
3. Color check: count the accent colors per screen (≤ 2 + island marker; crayons on the drawing desk do not count); no colored text on colored backgrounds; meaning never by color alone. If `theme.css` changed, run `pnpm --filter @dreamylearn/ui contrast` (every pair must PASS).
4. A failure on targets, contrast, navigation or overflow blocks `done`.
