---
name: safe-refactor
description: Refactor DreamyLearn code (rename, split, move, extract reusable components, hooks, services or packages) without changing behavior, protected by tests. Use whenever code is restructured or cleaned up, duplicated logic is spotted, or something "could be reusable", even when the user only says "clean this up".
---

# Safe refactor

Full rules: `docs/07-engineering/testing-and-refactoring.md` §4 and "where reusable code lives" in `docs/07-engineering/coding-standards.md`. The steps below are the working checklist.

1. **Green baseline.** Run the tests for the affected app or package. If anything fails, stop and report it: don't refactor on a red build.
2. **Lock the behavior.** If the code lacks tests for what you'll touch, write characterization tests against its public behavior first and commit them alone (`test: lock behavior of <unit>`).
3. **Choose the target.** Used in one feature → stays in it; several features → `src/shared/`; both apps → `packages/*`; API → `Common/` or `Infrastructure/`. Extract only on the 2nd–3rd repeat.
4. **Small steps.** One move/rename/extract at a time; run the tests after each. Replace duplicate call sites one by one.
5. **Keep contracts.** Public inputs and outputs (feature `index.ts`, endpoints, lesson-pack schema) stay the same. Needing to change one means it's a feature change: stop and ask, or log a decision.
6. **Finish.** All tests, typecheck, lint and the bundle-size check are green. Commit as `refactor: <what>` with no behavior changes mixed in. Never delete or weaken a test to get green.

Report: what moved where, tests added, and the final test result.
