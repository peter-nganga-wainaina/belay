#!/usr/bin/env bash
# Starts the local backend with the Claude connector: what `npm run backend:start` starts, plus
# the Edge Function runtime. These scripts are run directly because every script in package.json
# counts towards the app's fingerprint, so adding one would stop over-the-air updates reaching
# installed apps.
#
#   scripts/connector/start-backend.sh
set -euo pipefail
cd "$(dirname "$0")/../.."

node scripts/connector/build.mjs
npx supabase start -x storage-api,imgproxy,postgres-meta,studio,logflare,vector,supavisor
