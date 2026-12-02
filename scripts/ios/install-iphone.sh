#!/usr/bin/env bash
# Builds Belay in release mode and installs it on an iPhone plugged into this Mac, signed with a
# free Apple ID. Such a build stops opening after 7 days (run this again) and can't get pushes.
# Over-the-air updates from main still reach it. Steps to set up the Mac: docs/IPHONE.md.
set -euo pipefail
cd "$(dirname "$0")/../.."

fail() { echo "install-iphone: $*" >&2; exit 1; }

[[ $(xcode-select -p 2>/dev/null) == *Xcode*.app/* ]] \
  || fail 'Xcode is not selected. Install it, then run: sudo xcode-select -s /Applications/Xcode.app'
command -v pod >/dev/null || fail 'CocoaPods is missing. Run: brew install cocoapods'

# The app must talk to the hosted backend, so take the production values from EAS (the same
# ones the Android release uses) and ignore the local .env, which points at the local database.
env_file=$(mktemp)
trap 'rm -f "$env_file"' EXIT
npm run --silent eas -- env:pull --environment production --path "$env_file" --non-interactive
set -a
# shellcheck source=/dev/null
. "$env_file"
set +a
: "${EXPO_PUBLIC_SUPABASE_URL:?EAS gave no EXPO_PUBLIC_SUPABASE_URL for production}"
export EXPO_NO_DOTENV=1 APPLE_FREE_TEAM=1
# CocoaPods stops when the terminal does not say it uses UTF-8.
export LANG="${LANG:-en_US.UTF-8}"

npx expo prebuild --platform ios --clean --no-install # expo run:ios installs the pods
if grep -q aps-environment ios/Belay/Belay.entitlements; then
  fail 'the build still asks for push notifications, which a free Apple ID cannot sign'
fi

# Install on the iPhone plugged in by cable, rather than asking (the list mixes in simulators).
# The first time, expo asks which Apple team to sign with. A cached build once left the Hermes
# framework unsigned, which the phone refuses to install, so every build starts clean.
devices=$(mktemp)
trap 'rm -f "$env_file" "$devices"' EXIT
xcrun devicectl list devices --json-output "$devices" >/dev/null
iphone=$(node -e '
  const { result } = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
  const phones = result.devices.filter((d) =>
    d.hardwareProperties?.reality === "physical" &&
    d.hardwareProperties?.deviceType === "iPhone" &&
    d.connectionProperties?.transportType === "wired");
  if (phones.length === 1) console.log(phones[0].hardwareProperties.udid);
' "$devices")
[[ -n $iphone ]] || fail 'plug in exactly one iPhone by cable, unlock it and tap Trust'

npx expo run:ios --device "$iphone" --configuration Release --no-build-cache
