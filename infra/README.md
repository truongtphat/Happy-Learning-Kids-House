# Local infra
1. Copy `.env.example` to `.env` (never commit `.env`) and replace every `change-me` ([commands](../docs/04-architecture/infrastructure.md#settings)); the API does not start with them.
2. Start: `docker compose -f infra/docker-compose.yml --env-file .env up -d --build`
3. Check: `curl http://localhost:8080/health` returns `{"status":"ok"}`
4. Stop: `docker compose -f infra/docker-compose.yml --env-file .env down` (add `-v` to delete data)
5. After **every** migration, give the login of AI tools its rights (safe to repeat): `dotnet run --project api/src/DreamyLearn.Api -- prepare-mcp-login`, with `ConnectionStrings__Default` (owner of the database) and `ConnectionStrings__Mcp` set. It creates that login the first time.
6. Load lessons into the database (after migrations; safe to repeat): `dotnet run --project api/src/DreamyLearn.Api -- import-catalog <absolute path to content/>` with `ConnectionStrings__Default` set. It reads `content/catalog.json` and `content/seed/*/lesson.json`, publishes each lesson version, and refuses a lesson id used twice. Scenes from `content/scenes/` are added only when they are new.
