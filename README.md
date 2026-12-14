# Belay

Shared goals, habits and to-dos for two users. See `SPEC.md` for the product spec and
`prototype.html` for the visual reference.

## Run it

```bash
npm install
npx supabase start   # the local backend; start Docker first (e.g. `colima start`)
npm start            # scan the QR code with Expo Go, or press w for web
```

The app reads the backend's address from `.env`. On a phone, `127.0.0.1` is the phone itself,
so put your computer's LAN address in `.env.local` (ignored by git), e.g.
`EXPO_PUBLIC_SUPABASE_URL=http://192.168.1.20:54321`. Sign-up codes arrive in Mailpit at
http://127.0.0.1:54324.

Web is good for quick layout checks, but the app ships on iOS and Android only. Check anything
involving touch, haptics, notifications or animation on a phone.

## Check it

| Command                  | What it does                                                   |
| ------------------------ | -------------------------------------------------------------- |
| `npm test`               | Jest: unit and integration tests                               |
| `npm run test:watch`     | Reruns tests as you save                                       |
| `npm run typecheck`      | TypeScript, strict                                             |
| `npm run lint`           | ESLint (Expo config + Prettier)                                |
| `npm run format`         | Prettier, writes fixes                                         |
| `npm run check`          | Everything CI runs, in one go                                  |
| `npm run widget:preview` | Redraws the Android widget's picker image from its real layout |

CI (`.github/workflows/ci.yml`) runs `npm run check`'s steps on every push.

## Tests

- **Unit tests** sit next to the code in `__tests__/` folders, e.g. `src/theme/__tests__/`.
- **Screen tests** live in the root `__tests__/` and render the real route tree in `src/app`
  with `expo-router/testing-library`, driving it through the UI as a user would. They use
  in-memory fakes (e.g. `FakeAuthService`), so they need no backend.
- **Backend integration tests** live in `integration/` and run against local Supabase (see
  Database below).
- Test files end in `-test.ts(x)`. Never put them inside `src/app/`, where every file is a route.

## Database

Supabase runs locally in Docker (on macOS, start Docker first, e.g. `colima start`).

| Command                    | What it does                                        |
| -------------------------- | --------------------------------------------------- |
| `npm run db:start`         | Starts local Postgres with every migration applied  |
| `npm run db:reset`         | Rebuilds the local database from the migrations     |
| `npm run db:lint`          | Checks the schema for problems                      |
| `npm run test:db`          | pgTAP tests in `supabase/tests`, incl. RLS policies |
| `npm run backend:start`    | Starts the database plus Auth, the API and Mailpit  |
| `npm run test:integration` | Tests in `integration/` against the local backend   |

Schema changes go in `supabase/migrations`. Every table has Row Level Security, with tests
proving other users can't reach your rows.

Integration tests need `scripts/connector/start-backend.sh` (which adds the Claude connector; or a full `npx supabase start`). Emails the
local Auth sends, such as confirmation codes, appear in Mailpit at http://127.0.0.1:54324.
For about the first 20 seconds after a start, Auth sends Supabase's default link email instead
of the code email; the integration tests wait for that to pass.

## Build

`eas.json` defines two profiles: `preview` (internal install, APK on Android) and `production`
(store builds). Builds need an Expo account: `npx eas-cli@latest login`, then
`npx eas-cli@latest build --profile preview`.
