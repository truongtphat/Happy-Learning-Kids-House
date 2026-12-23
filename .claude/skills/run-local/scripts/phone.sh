#!/usr/bin/env bash
# Opens the kids app to phones on the same Wi-Fi over https. Run start.sh first.
# Usage: phone.sh <the same scratchpad dir>   Needs: openssl, pnpm install.
set -euo pipefail
S="$1"
REPO="$(cd "$(dirname "$0")/../../../.." && pwd)"
PORT=5443
IP="${PHONE_IP:-$(powershell -NoProfile -Command "(Get-NetIPConfiguration | Where-Object { \$_.IPv4DefaultGateway } | Select-Object -First 1).IPv4Address.IPAddress" | tr -d '\r')}"
[ -n "$IP" ] || { echo "No network address found; set PHONE_IP."; exit 1; }
mkdir -p "$S/phone"
# Throwaway certificate: the PIN, progress ids and sign-in cookies only work over https.
MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:2048 -nodes -days 7 -subj "/CN=DreamyLearn local" \
  -addext "subjectAltName=IP:$IP" -keyout "$S/phone/key.pem" -out "$S/phone/cert.pem" 2>/dev/null
(cd "$REPO/apps/kids" && VITE_API_URL="https://$IP:$PORT/api" pnpm exec vite build --outDir "$S/phone/app" --emptyOutDir > "$S/phone/build.log" 2>&1)
node "$REPO/.claude/skills/run-local/scripts/phone-server.mjs" "$S/phone" "$IP" "$PORT" > "$S/phone/server.log" 2>&1 < /dev/null &
sleep 2
cat "$S/phone/server.log"
