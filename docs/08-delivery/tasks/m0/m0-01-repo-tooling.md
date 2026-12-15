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
feature: M0-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [package.json, pnpm-workspace.yaml, pnpm-lock.yaml, tsconfig.base.json, eslint.config.js, .prettierrc.json, .prettierignore, .editorconfig, .gitattributes, .gitignore, .npmrc, .nvmrc]
---

# M0-01 Repo tooling

## Goal
Create the pnpm monorepo root with shared TypeScript, ESLint and Prettier config and repo hygiene files.

## Start from existing work
A previous worker left partial work on branch `worktree-agent-a70e41c9e9a8a1c8a` (commit "wip: partial work…"). In your worktree run `git merge --no-edit worktree-agent-a70e41c9e9a8a1c8a`, then **make every file match this card exactly**. That WIP commit also reformatted `.claude/skills/*.md`: revert those with `git checkout milestone/m0 -- .claude/skills` (they are out of scope).

## Files (write exactly this content)
**`package.json`**
```json
{
  "name": "dreamylearn",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@10.27.0",
  "engines": { "node": ">=24" },
  "scripts": {
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "typecheck": "pnpm -r --if-present typecheck",
    "test": "pnpm -r --if-present test",
    "build": "pnpm -r --if-present build"
  }
}
```
Then add dev dependencies (latest): `pnpm add -D -w typescript eslint @eslint/js typescript-eslint eslint-plugin-react-hooks eslint-plugin-react-refresh eslint-plugin-simple-import-sort globals prettier`

**`pnpm-workspace.yaml`**
```yaml
packages:
  - "apps/*"
  - "packages/*"
  - "content"
```

**`tsconfig.base.json`**
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "noEmit": true
  }
}
```

**`eslint.config.js`**
```js
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist', '**/dev-dist', '**/coverage', 'api/**', 'docs/**', '.claude/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'simple-import-sort': simpleImportSort,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': 'warn',
    },
  },
);
```

**`.prettierrc.json`**
```json
{
  "singleQuote": true,
  "semi": true,
  "trailingComma": "all",
  "printWidth": 100,
  "overrides": [{ "files": ["*.md", "*.yml", "*.yaml"], "options": { "singleQuote": false } }]
}
```

**`.prettierignore`** (docs and skills are validated by `check_docs.py`, not Prettier)
```
node_modules
dist
dev-dist
coverage
pnpm-lock.yaml
api
docs
.claude
```

**`.editorconfig`**
```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 2

[*.{cs,csproj,props,slnx}]
indent_size = 4
```

**`.gitattributes`**
```
* text=auto eol=lf
*.png binary
*.jpg binary
*.webp binary
*.avif binary
*.webm binary
*.m4a binary
*.woff2 binary
```

**`.gitignore`**
```
node_modules/
dist/
dev-dist/
coverage/
*.log
.DS_Store
# secrets: never commit
.env
.env.*
!.env.example
*.pem
*.key
*.pfx
*.p12
secrets/
appsettings.*.local.json
# .NET
bin/
obj/
*.user
.vs/
TestResults/
# tools
.idea/
playwright-report/
test-results/
.claude/worktrees/
```

**`.npmrc`**: `auto-install-peers=true` · **`.nvmrc`**: `24`

## Steps
1. Merge the WIP branch and revert `.claude/skills` (see above).
2. Write every file above exactly.
3. Run `pnpm install`.
4. Run the static checks.

## Tests to write
None (configuration only). Gate M0-TA verifies the tooling.

## Static checks (all must pass)
- `pnpm install` → exit 0; `pnpm-lock.yaml` exists
- `pnpm lint` → exit 0
- `pnpm format:check` → exit 0 (if not, run `pnpm format` once, then recheck)
- `git status --short` → no `node_modules/` listed
- `python .claude/skills/security-review/scripts/security_scan.py` → prints `OK`

## Out of scope
Any `apps/`, `packages/`, `api/`, `content/` folders; git hooks; CI.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
