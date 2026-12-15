---
category: delivery
title: "M0-05 Local infra (Docker)"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/hosting.md
id: M0-05
milestone: M0
wave: 2
depends_on: [M0-02]
model: haiku
owns: [infra/, api/Dockerfile, api/.dockerignore, .env.example]
---

# M0-05 Local infra (Docker)

## Goal
One command starts PostgreSQL and the API locally, using the same container setup that will later run on the VPS.

## Context (read only these)
- `docs/04-architecture/hosting.md` § Services
- `api/src/DreamyLearn.Api/` (created by M0-02)

## Steps
1. `api/Dockerfile`: multi-stage build, `mcr.microsoft.com/dotnet/sdk:10.0` → `mcr.microsoft.com/dotnet/aspnet:10.0` (a chiseled variant if it works). Run as non-root, expose 8080, env `DOTNET_gcServer=0`.
2. `api/.dockerignore`: `bin`, `obj`, `tests`, `*.user`.
3. `infra/docker-compose.yml`: services `db` (`postgres:18`, named volume, healthcheck `pg_isready`) and `api` (build `../api`, depends on a healthy `db`, port `127.0.0.1:8080:8080` (bind to localhost only; Postgres has **no** published port), `ConnectionStrings__Default` from env).
4. `.env.example` at the repo root: `POSTGRES_USER=dreamylearn`, `POSTGRES_PASSWORD=change-me`, `POSTGRES_DB=dreamylearn`, `ConnectionStrings__Default=...` (no real secrets).
5. `infra/README.md`: 5 lines max: copy `.env.example` to `.env`, `docker compose -f infra/docker-compose.yml --env-file .env up -d`, check `/health`.

## Acceptance criteria
- [ ] `docker compose -f infra/docker-compose.yml --env-file .env.example up -d --build` starts both services
- [ ] `curl http://localhost:8080/health` returns `{"status":"ok"}`
- [ ] `docker compose ... down -v` cleans up
- [ ] No real secrets committed

## Out of scope
- Cloudflare Tunnel and VPS (M3-11). EF Core / migrations (M3-01).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
