---
category: delivery
title: "M0-04 UI package: tokens and Button"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/color-and-eye-comfort.md
  - 02-brand/ux-ui-guidelines.md
id: M0-04
milestone: M0
feature: M0-FB
type: build
wave: 2
depends_on: [M0-01]
model: haiku
owns: [packages/ui/]
---

# M0-04 UI package: tokens and Button

## Goal
Package `@dreamylearn/ui`: the calm palette as a Tailwind v4 theme plus the first reusable component, `Button`, sized for children.

## Files
| File | Purpose |
|---|---|
| `packages/ui/package.json` | Package config |
| `packages/ui/tsconfig.json` | Extends the base config |
| `packages/ui/vitest.config.ts` | jsdom test config |
| `packages/ui/vitest.setup.ts` | Loads jest-dom matchers |
| `packages/ui/src/theme.css` | Design tokens (the only colors allowed) |
| `packages/ui/src/components/Button/Button.tsx` | Button component |
| `packages/ui/src/components/Button/Button.test.tsx` | Tests (written, not run) |
| `packages/ui/src/index.ts` | Public exports |

## Steps
1. **`package.json`**
```json
{
  "name": "@dreamylearn/ui",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts", "./theme.css": "./src/theme.css" },
  "scripts": { "typecheck": "tsc --noEmit", "test": "vitest run" },
  "peerDependencies": { "react": "^19.0.0", "react-dom": "^19.0.0" }
}
```
Then: `pnpm --filter @dreamylearn/ui add -D react react-dom @types/react @types/react-dom typescript vitest jsdom @vitejs/plugin-react @testing-library/react @testing-library/user-event @testing-library/jest-dom`

2. **`tsconfig.json`**: `{ "extends": "../../tsconfig.base.json", "compilerOptions": { "types": ["vitest/globals", "@testing-library/jest-dom"] }, "include": ["src", "vitest.config.ts", "vitest.setup.ts"] }`
   **`vitest.config.ts`**: `defineConfig({ plugins: [react()], test: { environment: 'jsdom', globals: true, setupFiles: ['./vitest.setup.ts'] } })` (import `react` from `@vitejs/plugin-react`).
   **`vitest.setup.ts`**: `import '@testing-library/jest-dom/vitest';`

3. **`src/theme.css`** (exact values from `docs/02-brand/color-and-eye-comfort.md`; add **no other colors**):
```css
@theme {
  --color-paper: #faf7f2;
  --color-card: #fffdf9;
  --color-surface-muted: #f1ece3;
  --color-border: #ddd5c8;
  --color-ink: #2f3437;
  --color-ink-soft: #5b6166;
  --color-primary: #3a7699;
  --color-primary-soft: #dceaf2;
  --color-reward: #f2cb6b;
  --color-success: #4f8a5f;
  --color-success-soft: #e3f0e5;
  --color-retry: #b86e45;
  --color-retry-soft: #f7e5d9;
  --color-island-language: #7fa6c4;
  --color-island-math: #d2b26e;
  --color-island-science: #8fb48d;
  --color-island-logic: #a99cc8;
  --color-island-stories: #cf9e91;

  --font-heading: 'Fredoka', ui-rounded, system-ui, sans-serif;
  --font-body: 'Nunito', system-ui, sans-serif;
  --text-body: 1.25rem;
  --text-prompt: 1.75rem;
  --radius-card: 20px;
  --radius-button: 16px;
  --shadow-soft: 0 2px 8px rgb(47 52 55 / 0.08);
}

@layer base {
  body {
    background-color: var(--color-paper);
    color: var(--color-ink);
    font-family: var(--font-body);
    font-size: var(--text-body);
    line-height: 1.5;
  }
  :lang(vi) { line-height: 1.6; }
}
```

4. **`src/components/Button/Button.tsx`**
```tsx
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'md' | 'lg';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
};

const BASE_CLASSES =
  'inline-flex min-w-14 items-center justify-center gap-2 rounded-[var(--radius-button)] px-6 font-heading font-semibold ' +
  'transition-transform active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 ' +
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary ' +
  'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-soft';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white shadow-soft',
  secondary: 'border-2 border-primary bg-card text-primary',
  ghost: 'bg-transparent text-ink',
};

// 56 px and 64 px: child-sized tap targets (see docs/02-brand/ux-ui-guidelines.md §3).
const SIZE_CLASSES: Record<ButtonSize, string> = { md: 'min-h-14 text-xl', lg: 'min-h-16 text-2xl' };

export function Button({ variant = 'primary', size = 'md', icon, className = '', children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`} {...rest}>
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      {children}
    </button>
  );
}
```
   **`src/index.ts`**: `export { Button } from './components/Button/Button'; export type { ButtonProps } from './components/Button/Button';`

## Tests to write (don't run; gate M0-TB runs them)
File `src/components/Button/Button.test.tsx` (`describe('Button')`), using `render`, `screen`, `userEvent`:
| Test name | Asserts |
|---|---|
| `renders its label` | `getByRole('button', { name: 'Start' })` is in the document |
| `calls onClick when tapped` | click → handler called once |
| `does not call onClick when disabled` | disabled + click → handler not called |
| `is reachable with the keyboard` | `userEvent.tab()` → button has focus |
| `has a child-sized tap target` | md → class contains `min-h-14`; lg → contains `min-h-16` |
| `hides the icon from screen readers` | icon wrapper has `aria-hidden="true"` |

## Static checks (all must pass)
- `pnpm install` → exit 0
- `pnpm --filter @dreamylearn/ui typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `grep -rEn "#[0-9a-fA-F]{3,6}" packages/ui/src --include=*.tsx` → no output (colors only in `theme.css`)

## Out of scope
Font files (apps self-host them), other components.

## Report (filled in by the sub-agent)
- **Summary:** `@dreamylearn/ui` package with the calm palette as a Tailwind v4 `@theme` (`theme.css`) and the child-sized `Button` (md 56 px, lg 64 px). Tests written, not run.
- **Files changed:** `packages/ui/package.json`, `packages/ui/tsconfig.json`, `packages/ui/vitest.config.ts`, `packages/ui/vitest.setup.ts`, `packages/ui/src/theme.css`, `packages/ui/src/components/Button/Button.tsx`, `packages/ui/src/components/Button/Button.test.tsx`, `packages/ui/src/index.ts`, `pnpm-lock.yaml` (via `pnpm add`).
- **Static checks + results:**
  - `pnpm install`: exit 0
  - `pnpm --filter @dreamylearn/ui typecheck`: exit 0
  - `pnpm lint`: exit 0 (after `eslint --fix` sorted the exports in `index.ts`)
  - `pnpm format:check`: exit 0 (after `prettier --write` on `Button.tsx` and `theme.css`)
  - `grep -rEn "#[0-9a-fA-F]{3,6}" packages/ui/src --include=*.tsx`: no output
- **Deviations from the card:** none in content. Formatting-only changes were applied by the project's own fixers to satisfy the lint and format gates.
- **Notes for the next agent:** `tailwindcss` is not a dependency of this package (the card's list omits it). Apps that consume `theme.css` and the Button classes must add Tailwind v4. The test file imports `vitest` explicitly, so the gate's `vitest` run works with or without the globals.
