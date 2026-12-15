# Local infra
1. Copy `.env.example` to `.env` (never commit `.env`) and change the password.
2. Start: `docker compose -f infra/docker-compose.yml --env-file .env up -d --build`
3. Check: `curl http://localhost:8080/health` returns `{"status":"ok"}`
4. Stop: `docker compose -f infra/docker-compose.yml --env-file .env down` (add `-v` to delete data)
