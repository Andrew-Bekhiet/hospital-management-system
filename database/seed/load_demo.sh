#!/usr/bin/env bash
# Hospital Management System — load the HOS-11 fictional demo dataset.
#
# One command, safe to repeat:
#
#   ./database/seed/load_demo.sh
#
# Connection settings come from the usual libpq environment variables
# (PGHOST, PGPORT, PGUSER, PGPASSWORD). The target database defaults to "hms"
# and can be overridden with PGDATABASE:
#
#   PGDATABASE=hms_demo ./database/seed/load_demo.sh
#
# The script creates the database when it is missing, applies schema.sql when
# the database has no tables yet, then loads roles and demo data. The seed is
# idempotent: a second run updates the same rows instead of duplicating them.

set -euo pipefail

DB_NAME="${PGDATABASE:-hms}"
SEED_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DB_DIR="$(dirname "$SEED_DIR")"

if ! command -v psql >/dev/null 2>&1; then
    echo "error: psql is not installed or not on PATH" >&2
    exit 1
fi

db_exists="$(psql -d postgres -Atq -v db="$DB_NAME" <<'SQL'
SELECT 1 FROM pg_database WHERE datname = :'db';
SQL
)"
if [ -z "$db_exists" ]; then
    echo "creating database $DB_NAME"
    createdb "$DB_NAME"
fi

if [ "$(psql -d "$DB_NAME" -Atqc "SELECT to_regclass('public.users') IS NOT NULL")" != "t" ]; then
    echo "applying database/schema.sql"
    psql -v ON_ERROR_STOP=1 -d "$DB_NAME" -f "$DB_DIR/schema.sql" >/dev/null
fi

echo "loading roles and permissions"
psql -v ON_ERROR_STOP=1 -d "$DB_NAME" -f "$SEED_DIR/roles_and_permissions.sql" >/dev/null

echo "loading demo data"
psql -v ON_ERROR_STOP=1 -d "$DB_NAME" -f "$SEED_DIR/demo_data.sql"

echo
echo "Demo dataset in $DB_NAME"
psql -d "$DB_NAME" -P pager=off <<'SQL'
SELECT r.code AS role, u.email, u.full_name, u.firebase_uid
FROM users u
JOIN roles r ON r.id = u.role_id
WHERE u.firebase_uid LIKE 'demo-%'
ORDER BY r.code;

SELECT a.status, count(*) AS appointments
FROM appointments a
JOIN patients p ON p.id = a.patient_id
JOIN users u ON u.id = p.user_id
WHERE u.firebase_uid LIKE 'demo-%'
GROUP BY a.status
ORDER BY a.status;

SELECT t.code AS lab_test, o.status AS order_status,
       (r.released_at IS NOT NULL) AS result_released
FROM lab_orders o
JOIN lab_tests t ON t.id = o.lab_test_id
LEFT JOIN lab_results r ON r.lab_order_id = o.id
JOIN encounters e ON e.id = o.encounter_id
JOIN patients p ON p.id = e.patient_id
JOIN users u ON u.id = p.user_id
WHERE u.firebase_uid LIKE 'demo-%';
SQL
