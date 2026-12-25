---
name: run-local
description: Start the whole DreamyLearn stack locally (API, kids app, admin CMS) with a seeded throwaway database so a change can be reviewed in a browser. Also opens the kids app on a real phone over Wi-Fi. Use when the user asks to run the app, try it on a phone, review it by hand, or see a screen working.
---

# Run local

1. Docker must be running with the `dreamylearn-dev-db` container (Postgres on 127.0.0.1:15433).
2. `bash .claude/skills/run-local/scripts/start.sh <scratchpad dir>`. It creates database `dreamylearn_review` (the user's own `dreamylearn` database is never touched; set `REVIEW_DB` for another name), applies migrations, prepares the restricted database login of AI tools, imports the seed catalog, creates admin `reviewer@example.com` and author `author@example.com` with one random password, then starts the API on 5080, kids on 5173 and admin on 5174. Secrets are generated into `<scratchpad>/env.sh`: never commit or paste them beyond the staff password the script prints.
   For `e2e:stack` start it with `KIDS_BUILT=1`: only the built kids app has a service worker, and without it every offline step waits until it fails.
3. Give the user the three URLs and the printed staff login. Logs: `<scratchpad>/{api,kids,admin}.log`.
4. **On a real phone** (same Wi-Fi): after step 2, `bash .claude/skills/run-local/scripts/phone.sh <scratchpad dir>` builds the kids app, serves it over https on port 5443 and prints the address with a QR code. Anyone on the same network can open it, so use a trusted one and stop it afterwards. The phone warns about the throwaway certificate; the user continues past it once. Only the kids app is reachable, never the Studio or `/staff`. Offline play cannot be tested this way: browsers refuse a service worker with such a certificate. Set `PHONE_IP` if the wrong address is found. Run the family journeys through it with `KIDS_URL=<address> pnpm --filter kids e2e:stack`.
5. Stop with `bash .claude/skills/run-local/scripts/stop.sh` when the user is done (only stop what this started).

Notes: `dotnet ef` ignores `ConnectionStrings__Default`, hence `--connection`. TTS and AI draft return 503 (no provider keys). The import also stores the seed pictures; publishing a lesson with any other picture that is not uploaded fails with `missing_media`.
