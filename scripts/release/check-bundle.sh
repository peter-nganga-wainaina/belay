#!/usr/bin/env bash
# Checks app bundles before they reach phones: each must point at the hosted Supabase project,
# never the local one. Used by the APK release and the over-the-air update. Run it through
# `eas env:exec production` so EXPO_PUBLIC_SUPABASE_URL is the hosted URL from EAS.
#   scripts/release/check-bundle.sh <bundle-file>...
set -euo pipefail

hosted=${EXPO_PUBLIC_SUPABASE_URL:?Run through eas env:exec production, which sets the hosted URL}

if [[ $# -eq 0 ]]; then
  echo "::error::No bundle given to check" >&2
  exit 1
fi
for bundle in "$@"; do
  # The exact URL: the Supabase library itself mentions supabase.co.
  if ! grep -aqF "$hosted" "$bundle"; then
    echo "::error::$bundle doesn't have the hosted Supabase URL" >&2
    exit 1
  fi
  if grep -aq '127\.0\.0\.1:54321' "$bundle"; then
    echo "::error::$bundle points at the local database" >&2
    exit 1
  fi
  echo "ok: $bundle"
done
