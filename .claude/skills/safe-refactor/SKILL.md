---
name: safe-refactor
description: Refactor DreamyLearn code (rename, split, move, extract reusable components, hooks, services or packages) without changing behavior, protected by tests. Use whenever code is restructured or cleaned up, duplicated logic is spotted, or something "could be reusable", even when the user only says "clean this up".
---

# Safe refactor

Follow `docs/07-engineering/testing-and-refactoring.md` §4 (green baseline → characterization tests → small steps → all checks green). Only the project-specific points are repeated here:

- **Where code goes:** one feature → stays in it; several features → `src/shared/`; both apps → `packages/*`; API → `Common/` or `Infrastructure/`. Extract only on the 2nd–3rd repeat.
- **Contracts that must not change:** feature `index.ts` exports, API endpoints, the lesson-pack schema. Needing to change one makes it a feature change: stop and ask, or log a decision.
- **Checks include the bundle-size budget** (`docs/04-architecture/overview.md`), not just tests, typecheck and lint.
- **Commits:** `test: lock behavior of <unit>` alone, then `refactor: <what>`. Never delete or weaken a test to get green.

Report: what moved where, tests added, and the final test result.
