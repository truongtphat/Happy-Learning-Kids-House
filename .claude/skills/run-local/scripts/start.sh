#!/usr/bin/env bash
# Starts API (5080), kids (5173) and admin (5174) against a throwaway database in the dev Postgres container.
# Usage: start.sh <scratchpad dir>   KIDS_BUILT=1 serves the built kids app (offline tests).   Needs: docker container dreamylearn-dev-db, dotnet, pnpm, openssl.
set -euo pipefail
S="$1"; mkdir -p "$S"
REPO="$(cd "$(dirname "$0")/../../../.." && pwd)"
DB="${REVIEW_DB:-dreamylearn_review}"
PGU=$(docker exec dreamylearn-dev-db printenv POSTGRES_USER)
PGP=$(docker exec dreamylearn-dev-db printenv POSTGRES_PASSWORD)
docker exec dreamylearn-dev-db psql -U "$PGU" -d postgres -c "create database $DB" >/dev/null 2>&1 || true
cat > "$S/env.sh" <<ENV
export ASPNETCORE_ENVIRONMENT=Development
export ConnectionStrings__Default="Host=127.0.0.1;Port=15433;Database=$DB;Username=$PGU;Password=$PGP"
export ConnectionStrings__Mcp="Host=127.0.0.1;Port=15433;Database=$DB;Username=${DB}_mcp;Password=$(openssl rand -hex 16)"
export Jwt__SigningKey="$(openssl rand -hex 32)"
export SecondStep__Key="$(openssl rand -base64 32)"
export AiSignIn__PublicOrigin=http://localhost:5080
export AiSignIn__StudioOrigin=http://localhost:5174
export Cors__AllowedOrigins__0=http://localhost:5173
export Cors__AllowedOrigins__1=http://localhost:5174
export Media__LocalRoot="$S/media"
export ASPNETCORE_URLS=http://localhost:5080
export RateLimiting__AuthPermitPerMinute=200
export RateLimiting__GlobalPermitPerMinute=5000
export STAFF_PASSWORD="Review-$(openssl rand -hex 6)-pw"
ENV
. "$S/env.sh"
cd "$REPO"
dotnet build api/src/DreamyLearn.Api >/dev/null
dotnet ef database update --no-build --project api/src/DreamyLearn.Api --connection "$ConnectionStrings__Default" >/dev/null
dotnet run --no-build --project api/src/DreamyLearn.Api -- prepare-mcp-login >/dev/null
dotnet run --no-build --project api/src/DreamyLearn.Api -- import-catalog "$REPO/content" >/dev/null
dotnet run --no-build --project api/src/DreamyLearn.Api -- create-staff reviewer@example.com admin >/dev/null || true
dotnet run --no-build --project api/src/DreamyLearn.Api -- create-staff author@example.com author >/dev/null || true
(dotnet run --no-build --project api/src/DreamyLearn.Api --no-launch-profile > "$S/api.log" 2>&1 &)
pnpm --filter @dreamylearn/content build-packs >/dev/null
export VITE_API_URL=http://localhost:5080
if [ -n "${KIDS_BUILT:-}" ]; then
  # Only the built app has a service worker, which every offline step of the tests needs.
  (cd apps/kids && VITE_ADMIN_ORIGIN=http://localhost:5174 pnpm build >/dev/null)
  (cd apps/kids && pnpm exec vite preview --port 5173 --strictPort > "$S/kids.log" 2>&1 &)
else
  (cd apps/kids && VITE_ADMIN_ORIGIN=http://localhost:5174 pnpm exec vite --port 5173 --strictPort > "$S/kids.log" 2>&1 &)
fi
(cd apps/admin && VITE_KIDS_ORIGIN=http://localhost:5173 pnpm exec vite --port 5174 --strictPort > "$S/admin.log" 2>&1 &)
sleep 20
curl -s localhost:5080/health; echo
echo "kids http://localhost:5173  admin http://localhost:5174  staff reviewer@example.com (admin), author@example.com (author) / $STAFF_PASSWORD"
