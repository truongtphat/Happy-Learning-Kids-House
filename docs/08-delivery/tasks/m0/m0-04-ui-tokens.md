---
category: delivery
title: "M0-04 UI package: tokens and Button"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/color-and-eye-comfort.md
  - 02-brand/ux-ui-guidelines.md
id: M0-04
milestone: M0
wave: 2
depends_on: [M0-01]
model: sonnet
owns: [packages/ui/]
---

# M0-04 UI package: tokens and Button

## Goal
`@dreamylearn/ui` holds the design tokens (as a Tailwind v4 theme) and the first reusable component, so both apps share one look from day one.

## Context (read only these)
- `docs/02-brand/color-and-eye-comfort.md` § Palette (exact token names and hex values)
- `docs/02-brand/ux-ui-guidelines.md` §3 (buttons, targets), §4 (typography), §6 (motion)
- `docs/07-engineering/coding-standards.md` §3 (frontend rules)

## Steps
1. Package `packages/ui` (`@dreamylearn/ui`, ESM). Peer deps: `react`, `react-dom` (19). Dev: `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `@vitejs/plugin-react`, `tailwindcss` v4. Scripts: `typecheck`, `test`.
2. `src/theme.css`: Tailwind v4 `@theme` with **exactly** the palette tokens from the color doc (neutrals `paper`, `card`, `surface-muted`, `border`, `ink`, `ink-soft`; accents `primary`, `primary-soft`, `reward`, `success`, `success-soft`, `retry`, `retry-soft`; island markers `island-language`… `island-stories`). Fonts `--font-heading: "Fredoka"`, `--font-body: "Nunito"`; child text sizes (`--text-body: 1.25rem`, `--text-prompt: 1.75rem`); radii `--radius-card: 20px`, `--radius-button: 16px`; one soft shadow. Set the page base: `paper` background, `ink` text, line height 1.5. **No other colors.**
3. `src/components/Button/Button.tsx`: variants `primary | secondary | ghost`, sizes `md | lg`; min height **56 px** (`lg` 64 px) and min width 56 px (child tap targets); optional leading icon slot; pressed state (slight scale-down, disabled under reduced motion); visible 3 px `primary` focus ring; `disabled` state; forwards native button props; children as the label (no strings inside the component).
4. `Button.test.tsx`: renders its label, calls `onClick`, does not call it when disabled, is reachable by keyboard.
5. `src/index.ts` exports `Button`; `package.json` `exports` includes `"./theme.css"`.

## Acceptance criteria
- [ ] `pnpm --filter @dreamylearn/ui test` passes (≥ 4 tests)
- [ ] `pnpm --filter @dreamylearn/ui typecheck` passes
- [ ] `pnpm lint` and `pnpm format:check` exit 0
- [ ] No hard-coded colors in the component (tokens only); `theme.css` contains only the documented palette
- [ ] A test asserts the button's min height class/style (≥ 56 px)

## Out of scope
- Fonts files (apps self-host them), other components, final contrast tuning (M1-04).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
