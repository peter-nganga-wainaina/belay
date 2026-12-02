# Installing Belay on an iPhone (free Apple ID)

```
Mac (Xcode + free Apple ID) ──cable──▶ iPhone ──▶ Belay, signed for 7 days
                                                      │
                     push to main ──▶ CI ──▶ EAS Update (over the air, still arrives)
```

A free Apple ID can sign an app for your own phone without the Apple Developer Program. The catch:

| Works                                | Doesn't                                 |
| ------------------------------------ | --------------------------------------- |
| The whole app, on the hosted backend | Pushes from the partner (nudges, ticks) |
| Reminders the phone schedules itself | Opening after 7 days (reinstall)        |
| Over-the-air updates from `main`     | Installing on someone else's phone      |

The build leaves out the push permission (`APPLE_FREE_TEAM` in `app.config.ts`), because a free
Apple ID can't sign it.

## Once, on the Mac

1. Install **Xcode** from the App Store and open it once to finish installing.
2. In Terminal (these ask for the Mac's password):
   ```bash
   sudo xcode-select -s /Applications/Xcode.app
   ```
   ```bash
   sudo xcodebuild -license accept
   ```
3. Xcode → Settings → **Components**: install the iOS platform if it isn't there.
4. Xcode → Settings → **Accounts** → `+` → Apple ID: sign in. This makes a "Personal Team".
5. CocoaPods, if `pod --version` fails:
   ```bash
   brew install cocoapods
   ```

## Once, on the iPhone

1. Plug it into the Mac and tap **Trust** on the phone.
2. Settings → Privacy & Security → **Developer Mode** → on. The phone restarts; confirm.

## Install (and every 7 days)

```bash
./scripts/ios/install-iphone.sh
```

It installs on the iPhone plugged in by cable. The first time, it asks which team to sign with:
pick the Personal Team.
Each build starts from scratch and takes 10 to 15 minutes.

The first time only, the app won't open until you trust it: on the iPhone, Settings → General →
**VPN & Device Management** → your Apple ID → Trust.

## If something goes wrong

| Message                                | Fix                                                                                                                                                                                                                                                                               |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "Xcode is not selected"                | Step 2 above                                                                                                                                                                                                                                                                      |
| Signing asks for a different bundle ID | Another account already uses `com.belayapp.mobile`; ask before changing it, as Android uses it too                                                                                                                                                                                |
| "Untrusted Developer" on the phone     | Trust it under VPN & Device Management                                                                                                                                                                                                                                            |
| The app stops opening                  | The 7 days are up: run the script again                                                                                                                                                                                                                                           |
| `ApplicationVerificationFailed`        | macOS refused Xcode the signing key for one part (`errSecInternalComponent` in `.expo/xcodebuild.log`). Run `security set-key-partition-list -S apple-tool:,apple:,codesign: -s ~/Library/Keychains/login.keychain-db` once (it asks for the Mac password), then the script again |
