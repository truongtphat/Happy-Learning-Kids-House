---
category: architecture
title: "Infrastructure and integrations"
status: living
updated: 2026-12-25
related:
  - 04-architecture/hosting.md
  - 04-architecture/overview.md
  - 05-policies/security.md
---

# Infrastructure and integrations

What runs where, which settings it needs, and what is still missing. Choice of hosts and costs: [hosting](hosting.md).

## Built and planned
**Nothing is deployed yet:** it waits for the accounts ([M3-10](../08-delivery/tasks/m3/m3-10-accounts.md)).

| Part | State | Notes |
|---|---|---|
| API container, `docker-compose.yml` | Built | Not a root user; the database has no open port |
| Files on the server's disk (`LocalMediaStorage`) | Built | Behind `IMediaStorage` |
| Cloudflare Pages, R2, Tunnel | Planned, M3-11 | Header files for Pages exist |
| **Studio lessons reaching children** | **Missing** | The API writes `packs/` to its own folder, the kids app reads `/packs` of its own website. R2 must join them |
| Speech service | Planned | Interface exists; answers 503. [Options](../03-content/text-to-speech-options.md) |
| Sound encoder to Opus | Planned | Today the sound is passed through unchanged |
| AI drafts | Planned | Interface exists; answers 503 |
| Jobs in the background | Only the daily deletion of expired sessions, old requests and unused uploads, inside the API | Sound and packs are made during the request, at most 50 sounds at once |
| Backups | Planned, M3-11 | |
| Email (new password) | Planned | |
| Logs and alerts | Only container logs and `/health` | To be decided before the pilot |

## Planned production

```mermaid
flowchart LR
  user(["Families and staff"]) --> cf["Cloudflare<br/>DNS, TLS, firewall, CDN"]
  cf --> pages["Pages<br/>kids app, Studio, public page"]
  cf --> r2[("R2<br/>packs and media")]
  cf --> tunnel["Tunnel, no open port"]
  subgraph vps["One small server"]
    tunnel --> api["API"]
    api --> db[("PostgreSQL")]
  end
  api --> r2
  db --> backup["Nightly encrypted backup"] --> r2
```

## Integrations
| With | How | If it fails |
|---|---|---|
| Kids app ↔ API | HTTPS, JSON, OpenAPI | Play goes on, sync later |
| Studio ↔ kids app | Frame with `/preview`, messages between windows, both origins fixed | "Preview could not open"; editing goes on |
| Speech, AI drafts | Interfaces in the API | 503, the Studio says so |
| Gemini, Cloudflare Workers AI | Picture tools on the developer's computer, never in the apps | Make the picture by hand |

The apps call no other outside service: no analytics, no fonts, no trackers.

## Settings
Real values are only in a git-ignored `.env`, GitHub secrets or on the server ([rule](../05-policies/security.md)). `__` stands for a level: `Jwt__SigningKey`.

| Setting | For | Without it |
|---|---|---|
| `ConnectionStrings__Default` | API → database (secret) | API does not start (except in development) |
| `ConnectionStrings__Mcp` | AI tools → database (secret), with the login `dreamylearn_mcp`, which has no rights to anything about families. `prepare-mcp-login` creates it; run that after every migration | API does not start; in development AI tools use the main login. At most 70 connections for the API and 20 for AI tools, unless `Maximum Pool Size` says otherwise |
| `Jwt__SigningKey` | Signs access tokens, at least 32 bytes (secret) | API does not start; in development a new one at each start |
| `SecondStep__Key` | Encrypts the second step of staff: 32 random bytes as base64, `openssl rand -base64 32` (secret). **Keep a copy:** with another key every second step must be reset | API does not start; in development the second step is not available |
| `SecondStep__Required` | `true` tries the online rule in development | Required outside development, optional there |
| `AiSignIn__PublicOrigin`, `AiSignIn__StudioOrigin` | Our own addresses for the sign-in of AI tools, `https://…` without a path. Never taken from the request | API does not start; in development `localhost:5080` and `localhost:5174` |
| `AiSignIn__SigningKey` | Signs tokens of AI tools (secret): `openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -outform DER \| openssl base64 -A` | API does not start; in development a new one at each start |
| `AiSignIn__EncryptionKey` | Encrypts those tokens (secret): `openssl rand -base64 32`. With other keys every AI tool must connect again | As above |
| `Cors__AllowedOrigins__0`, `__1` … | Which websites may call the API: kids app and Studio | Development: only the kids app on `localhost:5173`. Otherwise none |
| `Media__LocalRoot` | Folder for media and packs | Default folder |
| `RateLimiting__GlobalPermitPerMinute`, `RateLimiting__AuthPermitPerMinute` | Limits, mainly for tests | 300 and 10 |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Database container (password: secret) | Database does not start |
| `VITE_API_URL` | Address of the API, fixed **while building** | Only offline parts work |
| `VITE_ADMIN_ORIGIN` | Kids app: who may embed `/preview` | Nobody |
| `VITE_KIDS_ORIGIN` | Studio: where the preview is | No preview |
| `VITE_PRIVACY_URL` | Link to the privacy notice | No link |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | Picture tool only (secret) | The tool stops |

## Commands on the server
| Task | Command |
|---|---|
| Change the database | `dotnet ef database update --connection …`; the API never does it by itself |
| Load the lessons of the repository | `import-catalog <folder>` ([steps](../../infra/README.md)) |
| Create a staff account | `create-staff <email> <role>`, no public sign-up for staff |
| Lost phone and recovery codes | `reset-second-step <email>`: removes the second step and ends all sessions; set it up again at once |

## From change to `main`

```mermaid
flowchart LR
  commit["Commit<br/>secrets, format, lint, docs"] --> push["Push<br/>tests of what changed"]
  push --> ci["GitHub Actions"]
  ci --> web["web: lint, types, tests, build, size, lessons"]
  ci --> e2e["e2e: browser"]
  ci --> apijob["api: format, build, tests"]
  ci --> docs["docs: links, tech docs, attack list"]
  ci --> sec["security: secrets, unsafe packages"]
  web & e2e & apijob & docs & sec --> pr["Pull request, demos, your approval"]
  pr --> main["main"]
```

Tests with the whole stack (`e2e:stack`) need a running API and run at the end of each milestone, not in CI. Releasing is not automatic yet (M3-11).

## Limits of today's design
- **One API process.** Sign-in slowdown and rate limits count in memory. A second process needs a shared place for them first.
- **Restarting the API** forgets those counters.
- Growing the database: [steps](database-design.md#growing).
