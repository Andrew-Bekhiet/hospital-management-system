#!/usr/bin/env bash
# Brings up the demo backend: PostgreSQL in Docker, the fictional seed, and the
# API on :8000 in dev auth mode. Safe to rerun.
#
#   scripts/demo-stack.sh           reuse the database as it is
#   scripts/demo-stack.sh --fresh   drop the database first, so bookings,
#                                   reschedules and queue entries made while
#                                   rehearsing are gone
#
# Needs docker, psql and node on PATH.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEV_PASSWORD="${DEV_AUTH_PASSWORD:-demo-pass-2026}"
FRESH=false
[ "${1:-}" = "--fresh" ] && FRESH=true

if docker ps --format '{{.Names}}' | grep -qx hms-postgres; then
  echo "reusing running hms-postgres"
elif docker ps -a --format '{{.Names}}' | grep -qx hms-postgres; then
  docker start hms-postgres >/dev/null
else
  docker run -d --name hms-postgres -p 5432:5432 \
    -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=postgres \
    postgres:16 >/dev/null
fi

for _ in $(seq 1 60); do
  docker exec hms-postgres pg_isready -U postgres -h 127.0.0.1 >/dev/null 2>&1 && break
  sleep 1
done
# The image restarts once during its first init, so wait for a second success.
sleep 2
docker exec hms-postgres pg_isready -U postgres -h 127.0.0.1 >/dev/null

export PGHOST=127.0.0.1 PGPORT=5432 PGUSER=postgres PGPASSWORD=postgres PGDATABASE=hms
if $FRESH; then
  psql -d postgres -qc "DROP DATABASE IF EXISTS hms WITH (FORCE)"
  echo "dropped database hms"
fi
"$REPO/database/seed/load_demo.sh" >/dev/null
echo "database hms seeded"

ENV_FILE="$REPO/backend/.env"
[ -f "$ENV_FILE" ] || cp "$REPO/backend/.env.example" "$ENV_FILE"
set_var() {
  if grep -q "^$1=" "$ENV_FILE"; then
    sed -i '' "s|^$1=.*|$1=$2|" "$ENV_FILE"
  else
    echo "$1=$2" >> "$ENV_FILE"
  fi
}
set_var AUTH_MODE dev
set_var DATABASE_URL "postgres://postgres:postgres@127.0.0.1:5432/hms"
set_var DEV_AUTH_PASSWORD "$DEV_PASSWORD"
set_var PORT 8000

cd "$REPO/backend"
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm install
fi

echo "starting API on :8000 (dev password: $DEV_PASSWORD)"
exec npm start
