#!/bin/bash
# Start the backend locally: makes sure PostgreSQL (Postgres.app) is running, then runs Spring Boot.
# Usage: cd backend && ./dev.sh
cd "$(dirname "$0")"
PG_BIN="/Applications/Postgres.app/Contents/Versions/latest/bin"
PG_DATA="$HOME/Library/Application Support/Postgres/var-17"

if [ ! -f .env ]; then
  echo "backend/.env not found. Copy .env.example to .env and fill it in."; exit 1
fi
if ! "$PG_BIN/pg_isready" -q -h localhost; then
  echo "Starting PostgreSQL..."
  "$PG_BIN/pg_ctl" -D "$PG_DATA" -l "$PG_DATA/postgres.log" start >/dev/null && sleep 2
fi
if lsof -nP -iTCP:8080 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Port 8080 is already in use: the backend is probably running already."; exit 0
fi
exec ./mvnw spring-boot:run
