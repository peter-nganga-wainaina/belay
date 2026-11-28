#!/usr/bin/env bash
# Decrypts a backup made by backup.sh and loads it into an empty Supabase database, in one
# transaction, so a failed restore leaves nothing half-loaded.
#
#   scripts/backup/restore.sh <backup-file> <age-private-key-file> <database-url>
#
# Restore into a fresh project, never over a database that has data. PSQL overrides how psql is
# run; it must be at least the server's major version.
set -euo pipefail

backup=${1:?usage: restore.sh <backup-file> <age-private-key-file> <database-url>}
identity=${2:?usage: restore.sh <backup-file> <age-private-key-file> <database-url>}
db_url=${3:?usage: restore.sh <backup-file> <age-private-key-file> <database-url>}
psql=${PSQL:-psql}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

age -d -i "$identity" "$backup" | tar -C "$work" -xf -

# Triggers stay off while data loads (session_replication_role = replica), as Supabase's
# restore guide does, so rows aren't re-processed by triggers such as the new-user profile one.
{
  cat "$work/roles.sql" "$work/schema.sql"
  echo 'SET session_replication_role = replica;'
  cat "$work/data.sql"
} | $psql "$db_url" --single-transaction --set ON_ERROR_STOP=1 --quiet --file -

echo "restore.sh: restored $backup"
