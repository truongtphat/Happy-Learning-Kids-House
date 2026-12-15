---
category: delivery
title: "M0-05 Local infra (Docker)"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/hosting.md
id: M0-05
milestone: M0
feature: M0-FA
type: build
wave: 2
depends_on: [M0-02]
model: haiku
owns: [infra/, api/Dockerfile, api/.dockerignore, .env.example]
---

# M0-05 Local infra (Docker)

## Goal
One command starts PostgreSQL and the API locally, with the same containers the VPS will use later.

## Files
| File | Purpose |
|---|---|
| `api/Dockerfile` | Multi-stage build, non-root runtime |
| `api/.dockerignore` | Keep build context small |
| `infra/docker-compose.yml` | `db` + `api` services |
| `.env.example` | Placeholder values only |
| `infra/README.md` | 5-line how-to |

## Steps
1. **`api/Dockerfile`**
```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/DreamyLearn.Api/DreamyLearn.Api.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080 \
    DOTNET_gcServer=0
COPY --from=build /app/publish .
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "DreamyLearn.Api.dll"]
```
2. **`api/.dockerignore`**: lines `**/bin`, `**/obj`, `tests`, `*.user`, `.vs`
3. **`infra/docker-compose.yml`**
```yaml
name: dreamylearn
services:
  db:
    image: postgres:18
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - db-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 5s
      timeout: 3s
      retries: 10
    # No published port: the database is only reachable inside the compose network.
  api:
    build: ../api
    depends_on:
      db:
        condition: service_healthy
    environment:
      ConnectionStrings__Default: ${ConnectionStrings__Default}
    ports:
      - "127.0.0.1:8080:8080"
volumes:
  db-data:
```
4. **`.env.example`** (placeholders only; real values go in a git-ignored `.env`)
```
POSTGRES_USER=dreamylearn
POSTGRES_PASSWORD=change-me
POSTGRES_DB=dreamylearn
ConnectionStrings__Default=Host=db;Port=5432;Database=dreamylearn;Username=dreamylearn;Password=change-me
```
5. **`infra/README.md`**
```markdown
# Local infra
1. Copy `.env.example` to `.env` (never commit `.env`) and change the password.
2. Start: `docker compose -f infra/docker-compose.yml --env-file .env up -d --build`
3. Check: `curl http://localhost:8080/health` returns `{"status":"ok"}`
4. Stop: `docker compose -f infra/docker-compose.yml --env-file .env down` (add `-v` to delete data)
```

## Tests to write
None. Gate M0-TA starts the stack and calls `/health`.

## Static checks (all must pass; Docker Desktop doesn't need to be running)
- `docker compose -f infra/docker-compose.yml --env-file .env.example config --quiet` → exit 0
- `python .claude/skills/security-review/scripts/security_scan.py` → prints `OK`

## Out of scope
EF Core/migrations (M3-01), Cloudflare Tunnel and VPS (M3-11).

## Report (filled in by the sub-agent)
- **Summary:** Added the API multi-stage Dockerfile, its .dockerignore, the compose file (db + api, db not published), the placeholder .env.example and the infra how-to. Built from the card verbatim.
- **Files changed:** `api/Dockerfile`, `api/.dockerignore`, `infra/docker-compose.yml`, `infra/README.md`, `.env.example`.
- **Static checks + results:**
  - `docker compose -f infra/docker-compose.yml --env-file .env.example config --quiet` → exit 0
  - `python .claude/skills/security-review/scripts/security_scan.py` → `OK: 4/4 scanners clean`
- **Deviations from the card:** None.
- **Notes for the next agent:** Docker image build and the `/health` check were not run (Docker daemon not required by the static checks). `.env` is already git-ignored; `.env.example` is un-ignored.
