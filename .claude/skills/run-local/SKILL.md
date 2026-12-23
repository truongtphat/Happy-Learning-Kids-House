---
name: run-local
description: Start the whole DreamyLearn stack locally (API, kids app, admin CMS) with a seeded throwaway database so a change can be reviewed in a browser. Use when the user asks to run the app, review it by hand, or see a screen working.
---

# Run local

1. Docker must be running with the `dreamylearn-dev-db` container (Postgres on 127.0.0.1:15433).
2. `bash .claude/skills/run-local/scripts/start.sh <scratchpad dir>`. It creates database `dreamylearn_review` (the user's own `dreamylearn` database is never touched; set `REVIEW_DB` for another name), applies migrations, imports the seed catalog, creates admin `reviewer@example.com` and author `author@example.com` with one random password, then starts the API on 5080, kids on 5173 and admin on 5174. Secrets are generated into `<scratchpad>/env.sh`: never commit or paste them beyond the staff password the script prints.
3. Give the user the three URLs and the printed staff login. Logs: `<scratchpad>/{api,kids,admin}.log`.
4. Stop with `bash .claude/skills/run-local/scripts/stop.sh` when the user is done (only stop what this started).

Notes: `dotnet ef` ignores `ConnectionStrings__Default`, hence `--connection`. TTS and AI draft return 503 (no provider keys). The import also stores the seed pictures; publishing a lesson with any other picture that is not uploaded fails with `missing_media`.
