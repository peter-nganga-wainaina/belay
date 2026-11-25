# Belay

Shared goals, habits and to-dos for two users. See `SPEC.md` for the product spec and
`prototype.html` for the visual reference.

## Run it

```bash
npm install
npm start        # scan the QR code with Expo Go, or press w for web
```

Web is good for quick layout checks, but the app ships on iOS and Android only. Check anything
involving touch, haptics, notifications or animation on a phone.

## Check it

| Command              | What it does                     |
| -------------------- | -------------------------------- |
| `npm test`           | Jest: unit and integration tests |
| `npm run test:watch` | Reruns tests as you save         |
| `npm run typecheck`  | TypeScript, strict               |
| `npm run lint`       | ESLint (Expo config + Prettier)  |
| `npm run format`     | Prettier, writes fixes           |
| `npm run check`      | Everything CI runs, in one go    |

CI (`.github/workflows/ci.yml`) runs `npm run check`'s steps on every push.

## Tests

- **Unit tests** sit next to the code in `__tests__/` folders, e.g. `src/theme/__tests__/`.
- **Integration tests** live in the root `__tests__/` and render the real route tree in `src/app`
  with `expo-router/testing-library`, driving it through the UI as a user would.
- Test files end in `-test.ts(x)`. Never put them inside `src/app/`, where every file is a route.

## Build

`eas.json` defines two profiles: `preview` (internal install, APK on Android) and `production`
(store builds). Builds need an Expo account: `npx eas-cli@latest login`, then
`npx eas-cli@latest build --profile preview`.
