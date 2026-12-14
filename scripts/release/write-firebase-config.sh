#!/usr/bin/env bash
# Writes Firebase's google-services.json from the GitHub secret, outside the checkout, and points
# GOOGLE_SERVICES_JSON at it for the steps that follow. The APK build and the over-the-air update
# both need it: the file counts towards Android's runtime version, so an update published without
# it matches no installed APK, and phones ignore it without saying so.
set -euo pipefail

: "${GOOGLE_SERVICES_JSON_BASE64:?The secret GOOGLE_SERVICES_JSON_BASE64 is missing}"
base64 --decode <<< "$GOOGLE_SERVICES_JSON_BASE64" > "$RUNNER_TEMP/google-services.json"
echo "GOOGLE_SERVICES_JSON=$RUNNER_TEMP/google-services.json" >> "$GITHUB_ENV"
