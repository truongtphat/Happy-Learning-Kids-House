---
name: ux-review
description: Review or build DreamyLearn child-facing UI for clarity, responsiveness (phone, iPad, desktop), calm colors and accessibility. Use whenever a task creates or changes screens, components, layouts, colors, buttons, text or navigation, when reviewing a UI task card's result, or when the user mentions UX, UI, design, colors, mobile, iPad or eye strain.
---

# UX review

Rules: `docs/02-brand/ux-ui-guidelines.md` (§8 is the checklist) and `docs/02-brand/color-and-eye-comfort.md` (palette tokens and rules). Read §8 and the palette tables; open the other sections only for a failing item.

## When building UI
- Use only palette tokens from `packages/ui` (`paper`, `card`, `ink`, `primary`, `reward`, `success`, `retry`, island markers); never raw hex values.
- One `primary` action per screen, at the bottom; Home/Back always in the same corner.
- Child targets ≥ 56 px (choices ≥ 96 px); body text ≥ 20 px; icon + short label + audio.
- Build tablet-first, then check phone and desktop widths and both orientations.

## When reviewing
1. Run the UI at phone (375), tablet (820 portrait + 1180 landscape) and desktop (1366) widths, in EN and VI. Use Playwright screenshots if available, otherwise the browser's responsive mode.
2. Go through the §8 checklist. Report only failures, each with file, element and fix.
3. Color check: count the accent colors per screen (≤ 2 + island marker); no colored text on colored backgrounds; meaning never by color alone. If `theme.css` changed, run `pnpm --filter @dreamylearn/ui contrast` (every pair must PASS).
4. A failure on targets, contrast, navigation or overflow blocks `done`.
