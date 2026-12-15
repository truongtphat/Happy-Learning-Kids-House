---
category: delivery
title: "M0-06 Kids app shell"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/overview.md
  - 02-brand/ux-ui-guidelines.md
id: M0-06
milestone: M0
feature: M0-FC
type: build
wave: 3
depends_on: [M0-01, M0-04]
model: haiku
owns: [apps/kids/]
---

# M0-06 Kids app shell

## Goal
An installable, offline-capable PWA shell for children: EN/VI i18n, routing, the shared calm theme, responsive base, tests and a 150 KB bundle budget. It shows one welcome screen.

## Files (all inside `apps/kids/`)
| File | Purpose |
|---|---|
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | App setup |
| `.size-limit.json` | Bundle budget |
| `public/icon-192.png`, `public/icon-512.png` | Placeholder icons (solid `#3a7699`) |
| `src/main.tsx` | Entry: fonts, CSS, i18n, render |
| `src/index.css` | Tailwind + theme + safe areas |
| `src/app/App.tsx` | Router + app shell |
| `src/shared/i18n/i18n.ts` | i18next setup |
| `src/locales/en.json`, `src/locales/vi.json` | Strings |
| `src/features/welcome/WelcomeScreen.tsx` | The only screen |
| `src/features/welcome/WelcomeScreen.test.tsx` | Tests (written, not run) |
| `src/locales/locales.test.ts` | EN/VI key parity test (written, not run) |
| `vitest.setup.ts` | jest-dom matchers |

## Steps
1. **`package.json`**: `{ "name": "kids", "private": true, "type": "module", "scripts": { "dev": "vite", "build": "tsc --noEmit && vite build", "preview": "vite preview", "typecheck": "tsc --noEmit", "test": "vitest run", "size": "size-limit" } }`
   Dependencies: `pnpm --filter kids add react react-dom react-router i18next react-i18next @fontsource/fredoka @fontsource/nunito @dreamylearn/ui@workspace:*`
   Dev: `pnpm --filter kids add -D vite @vitejs/plugin-react tailwindcss @tailwindcss/vite vite-plugin-pwa typescript @types/react @types/react-dom vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom size-limit @size-limit/preset-app`
2. **`tsconfig.json`**: `{ "extends": "../../tsconfig.base.json", "compilerOptions": { "types": ["vite/client", "vitest/globals", "@testing-library/jest-dom"] }, "include": ["src", "vite.config.ts", "vitest.setup.ts"] }`
3. **`vite.config.ts`**
```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'DreamyLearn',
        short_name: 'DreamyLearn',
        theme_color: '#faf7f2',
        background_color: '#faf7f2',
        display: 'standalone',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  test: { environment: 'jsdom', globals: true, setupFiles: ['./vitest.setup.ts'] },
});
```
4. **`index.html`**: standard Vite HTML with `<html lang="en">`, `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `<meta name="theme-color" content="#faf7f2">`, `<title>DreamyLearn</title>`, `<div id="root"></div>`, `<script type="module" src="/src/main.tsx"></script>`.
5. **`src/index.css`**
```css
@import 'tailwindcss';
@import '@dreamylearn/ui/theme.css';
@source '../../../packages/ui/src';

#root {
  min-height: 100dvh;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
}
```
6. **`src/main.tsx`**: import `@fontsource/fredoka/600.css`, `@fontsource/nunito/400.css`, `@fontsource/nunito/700.css`, `./index.css`, `./shared/i18n/i18n`; render `<StrictMode><App /></StrictMode>` into `#root`.
7. **`src/shared/i18n/i18n.ts`**
```ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '../../locales/en.json';
import vi from '../../locales/vi.json';

export const SUPPORTED_LANGUAGES = ['en', 'vi'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
const STORAGE_KEY = 'dreamylearn.language';

function readSavedLanguage(): Language {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'vi' ? 'vi' : 'en';
}

export function changeLanguage(language: Language) {
  localStorage.setItem(STORAGE_KEY, language);
  document.documentElement.lang = language;
  return i18n.changeLanguage(language);
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, vi: { translation: vi } },
  lng: readSavedLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
```
8. **Locales**: `en.json` → `{ "welcome": { "title": "Hello, Explorer!", "subtitle": "Ready to learn and play?", "switchLanguage": "Tiếng Việt" } }`; `vi.json` → `{ "welcome": { "title": "Xin chào, nhà thám hiểm!", "subtitle": "Sẵn sàng học và chơi chưa?", "switchLanguage": "English" } }`
9. **`src/app/App.tsx`**: `createBrowserRouter([{ path: '/', element: <WelcomeScreen /> }])` + `<RouterProvider router={router} />` (from `react-router`).
10. **`src/features/welcome/WelcomeScreen.tsx`**: `<main>` centered (`mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center gap-6 p-6 text-center`); `<h1 className="font-heading text-4xl md:text-5xl">{t('welcome.title')}</h1>`; `<p className="text-xl md:text-2xl text-ink-soft">{t('welcome.subtitle')}</p>`; a `<Button variant="secondary">` labelled `t('welcome.switchLanguage')` that calls `changeLanguage(i18n.language === 'en' ? 'vi' : 'en')`. No hard-coded strings.
11. **`.size-limit.json`**: `[{ "path": "dist/assets/*.js", "limit": "150 KB", "gzip": true }]`
12. **Icons**: create two solid `#3a7699` PNGs (192 and 512 px) with any method available (e.g. a 10-line Python script using only the standard library `zlib` + `struct`; don't add dependencies).
13. **`vitest.setup.ts`**: `import '@testing-library/jest-dom/vitest';` plus `beforeEach(() => localStorage.clear());`

## Tests to write (don't run; gate M0-TC runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `WelcomeScreen.test.tsx` | `shows the English welcome by default` | heading `Hello, Explorer!` |
| `WelcomeScreen.test.tsx` | `switches to Vietnamese` | click `Tiếng Việt` → heading `Xin chào, nhà thám hiểm!` |
| `WelcomeScreen.test.tsx` | `remembers the chosen language` | after the switch, `localStorage['dreamylearn.language'] === 'vi'` |
| `locales.test.ts` | `vi has every key that en has` | flatten both JSON objects; the key sets are equal |

Import `../../shared/i18n/i18n` in the component tests so i18n is initialized.

## Static checks (all must pass)
- `pnpm install` → exit 0
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build` → exit 0 and `apps/kids/dist/sw.js` exists
- `pnpm --filter kids size` → within 150 KB
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Map, lessons, Dexie, TanStack Query, Zustand (M2).

## Report (filled in by the sub-agent)
- **Summary:** Built the kids PWA shell in `apps/kids`: Vite + React + Tailwind, react-router, i18next EN/VI with saved language, one welcome screen using `@dreamylearn/ui` Button, PWA manifest and service worker, placeholder icons. Tests written, not run.
- **Files changed:** everything listed in the card's Files table under `apps/kids/`, plus `pnpm-lock.yaml` (from `pnpm add`). Icons were generated with a stdlib-only Python script and are committed as PNG output.
- **Static checks + results:**
  - `pnpm install`: exit 0
  - `pnpm --filter kids typecheck`: exit 0
  - `pnpm --filter kids build`: exit 0, `apps/kids/dist/sw.js` exists
  - `pnpm --filter kids size`: 117.06 kB gzipped, within the 150 kB limit
  - `pnpm lint`: exit 0 (after `eslint --fix` import sorting in two test/setup files)
  - `pnpm format:check`: exit 0 (after `prettier --write` on four kids files)
- **Deviations from the card:** Lint and Prettier auto-fixes reformatted `WelcomeScreen.test.tsx`, `WelcomeScreen.tsx`, `index.css`, `.size-limit.json` and `vitest.setup.ts` (import order and line wrapping only, no rule changes). `pnpm install` reported ignored build scripts for `esbuild`; the build still succeeded.
- **Notes for the next agent:** The test files were not run (per the card); gate M0-TC runs them. Bundle is 117 kB gzipped, leaving headroom for M2 code. The root `README.md` and other docs were not touched.
