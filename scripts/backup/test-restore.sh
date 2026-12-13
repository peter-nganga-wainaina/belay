#!/usr/bin/env bash
# Proves a backup can be restored: backs up the local stack with a throwaway key, restores it
# into a second, empty local database, and checks every table has the same number of rows.
# The throwaway database and key are removed afterwards.
#
#   scripts/backup/test-restore.sh
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
supabase=${SUPABASE:-npx supabase}
source_db=postgresql://postgres:postgres@127.0.0.1:54322/postgres

work=$(mktemp -d)
restore_dir="$work/restore-stack"
container=supabase_db_belay-restore-test

cleanup() {
  $supabase stop --workdir "$restore_dir" --no-backup </dev/null >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

age-keygen -o "$work/key.txt" 2>/dev/null
age-keygen -y "$work/key.txt" >"$work/recipient.txt"

AGE_RECIPIENTS="$work/recipient.txt" "$here/backup.sh" "$work/backup.tar.age"

# An empty database of the same kind, on its own ports, so the everyday local stack is untouched.
mkdir -p "$restore_dir/supabase"
cat >"$restore_dir/supabase/config.jsonc" <<'EOF'
{
  "project_id": "belay-restore-test",
  "db": { "port": 55322, "shadow_port": 55320, "major_version": 17 }
}
EOF
$supabase db start --workdir "$restore_dir" </dev/null >/dev/null

# psql inside the container matches the server's version; files reach it through stdin.
PSQL="docker exec -i $container psql" \
  "$here/restore.sh" "$work/backup.tar.age" "$work/key.txt" \
  postgresql://postgres:postgres@localhost:5432/postgres

tables="auth.users public.profiles public.tasks public.habits public.habit_logs public.goals public.goal_steps public.rest_days public.claude_access"

count_rows() {
  for table in $tables; do
    printf '%s=%s ' "$table" "$(psql "$1" -At -c "select count(*) from $table")"
  done
}

expected=$(count_rows "$source_db")
if [[ $expected == *"auth.users=0 "* ]]; then
  echo "test-restore.sh: the local database has no users, so there is nothing to compare" >&2
  exit 1
fi
actual=$(count_rows postgresql://postgres:postgres@127.0.0.1:55322/postgres)

echo "local:    $expected"
echo "restored: $actual"
if [[ "$expected" != "$actual" ]]; then
  echo "test-restore.sh: FAIL, the restored copy differs" >&2
  exit 1
fi
# What Claude may do is checked by a function the API runs because of a role setting. Without the
# setting a restored project would let Claude's tokens do anything.
gate=$(psql postgresql://postgres:postgres@127.0.0.1:55322/postgres -At -c \
  "select 'pgrst.db_pre_request=gate.check_claude_request' = any (rolconfig) from pg_roles where rolname = 'authenticator'")
if [[ $gate != t ]]; then
  echo "test-restore.sh: FAIL, the restored copy doesn't check Claude's requests" >&2
  exit 1
fi
echo "test-restore.sh: PASS, every table restored with the same row count"
