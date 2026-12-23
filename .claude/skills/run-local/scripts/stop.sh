#!/usr/bin/env bash
# Stops what start.sh and phone.sh launched, by listening port (Git Bash on Windows).
for port in 5080 5173 5174 5443; do
  pid=$(netstat -ano | grep ":$port " | grep LISTENING | awk '{print $5}' | head -1)
  [ -n "$pid" ] && taskkill //PID "$pid" //F //T >/dev/null 2>&1
done
