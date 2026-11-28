#!/usr/bin/env bash
# Dumps a Supabase database (roles, schema and data, the format Supabase documents for moving a
# project), packs the three files and encrypts them with age for the public keys in
# recipients.txt. Only the matching private key, which never goes on GitHub, can read it.
#
#   scripts/backup/backup.sh <out-file> [database-url]
#
# Without a URL it dumps the local stack. SUPABASE overrides how the CLI is run, and
# AGE_RECIPIENTS which public keys to encrypt for (test-restore.sh uses a throwaway one).
set -euo pipefail

out=${1:?usage: backup.sh <out-file> [database-url]}
db_url=${2:-}
here=$(cd "$(dirname "$0")" && pwd)
supabase=${SUPABASE:-npx supabase}
recipients=${AGE_RECIPIENTS:-$here/recipients.txt}

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

target=()
if [[ -n $db_url ]]; then target=(--remote="$db_url"); fi

dump() {
  # The CLI brings a pg_dump that matches the server's Postgres version.
  $supabase db dump ${target[@]+"${target[@]}"} "$@" </dev/null
}

dump --role-only -f "$work/roles.sql"
dump -f "$work/schema.sql"
# Only the accounts (auth) and the app's tables (public). Belay keeps no files in Storage, and a
# fresh project refuses writes to some Storage tables, so copying them would break the restore.
dump --data-only --use-copy --schema auth,public -f "$work/data.sql"

# A dump with no data would still encrypt fine, so fail loudly rather than store an empty backup.
for part in roles schema data; do
  if [[ ! -s "$work/$part.sql" ]]; then
    echo "backup.sh: $part.sql is empty" >&2
    exit 1
  fi
done

tar -C "$work" -cf - roles.sql schema.sql data.sql | age -R "$recipients" -o "$out"
echo "backup.sh: wrote $out ($(wc -c <"$out" | tr -d ' ') bytes)"
