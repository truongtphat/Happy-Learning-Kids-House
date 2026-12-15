---
category: delivery
title: "M0-01 Repo tooling"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 07-engineering/coding-standards.md
id: M0-01
milestone: M0
wave: 1
depends_on: []
model: sonnet
owns: [package.json, pnpm-workspace.yaml, tsconfig.base.json, eslint.config.js, .prettierrc.json, .prettierignore, .editorconfig, .gitattributes, .gitignore, .npmrc, .nvmrc]
---

# M0-01 Repo tooling

## Goal
Create the JS/TS monorepo root: pnpm workspace, shared TypeScript/ESLint/Prettier config and repo hygiene files, so that every later package follows the same rules.

## Context (read only these)
- `docs/07-engineering/coding-standards.md` §5 (naming) and §7 (tooling)
- `docs/04-architecture/tech-stack.md` § Repository layout

## Steps
1. `package.json` (private): `"packageManager": "pnpm@10.27.0"`, `"engines": { "node": ">=24" }`, scripts:
   `lint` = `eslint .` · `format` = `prettier --write .` · `format:check` = `prettier --check .` · `typecheck` = `pnpm -r --if-present typecheck` · `test` = `pnpm -r --if-present test` · `build` = `pnpm -r --if-present build`.
   devDependencies (latest stable): `typescript`, `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-plugin-simple-import-sort`, `globals`, `prettier`.
2. `pnpm-workspace.yaml`: `packages: ["apps/*", "packages/*", "content"]` (`content` gets its package.json in M0-08).
3. `tsconfig.base.json`: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes: false`, `moduleResolution: "bundler"`, `module: "ESNext"`, `target: "ES2022"`, `jsx: "react-jsx"`, `isolatedModules`, `skipLibCheck`, `verbatimModuleSyntax`.
4. `eslint.config.js` (flat config): JS recommended + typescript-eslint `recommended` (not the type-checked preset, to keep lint fast), react-hooks, react-refresh (warn), simple-import-sort (error), `@typescript-eslint/no-explicit-any: error`, `no-console: warn`. Ignore `**/dist`, `**/coverage`, `**/dev-dist`, `api/**`.
5. `.prettierrc.json`: `{ "singleQuote": true, "semi": true, "trailingComma": "all", "printWidth": 100 }` plus an override `singleQuote: false` for `*.md`, `*.yml`, `*.yaml` (doc front-matter titles must keep double quotes). `.prettierignore`: `dist`, `coverage`, `pnpm-lock.yaml`, `api`, `docs/00-ideas`.
6. `.editorconfig`: utf-8, LF, final newline, trim trailing whitespace, 2 spaces (4 for `*.cs`, `*.csproj`).
7. `.gitattributes`: `* text=auto eol=lf`, plus `*.png *.jpg *.webp *.avif *.webm *.m4a binary`.
8. `.gitignore`: node_modules, dist, dev-dist, coverage, `.env` and `.env.*` (keep `.env.example`), **secrets: `*.pem`, `*.key`, `*.pfx`, `*.p12`, `secrets/`, `appsettings.*.local.json`**, `.DS_Store`, `*.log`, .NET `bin/` `obj/` `*.user`, `.vs/`, `.idea/`, `TestResults/`, `playwright-report/`, `test-results/`.
9. `.npmrc`: `auto-install-peers=true`. `.nvmrc`: `24`.
10. Run `pnpm install`, then `pnpm format` once so the existing markdown follows Prettier.

## Acceptance criteria
- [ ] `pnpm install` succeeds and creates `pnpm-lock.yaml`
- [ ] `pnpm lint` exits 0
- [ ] `pnpm format:check` exits 0
- [ ] `git status` shows no `node_modules` or build output
- [ ] `python .claude/skills/security-review/scripts/security_scan.py` prints `OK`

## Out of scope
- Any app or package folders (other cards).
- Git hooks (M0-10) and CI (M0-09).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
