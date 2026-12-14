# Belay in Claude

```
Claude ──▶ connector (Edge Function `mcp`) ──▶ database rules ──▶ the user's Belay
   │                                             read-only or full access, checked here
   └──▶ approval page (sign in, choose access) ──▶ Supabase's sign-in server
```

## Trying it locally

1. `scripts/connector/start-backend.sh`, then `node scripts/connector/register-local.mjs`. The
   second registers Claude, saves its ID in `.env.local` for Settings and prints the command for
   step 4.
2. `node --env-file=.env scripts/connector/serve-page.mjs`, and leave it running.
3. `npm run web`, and create a local account. Its code arrives at http://127.0.0.1:54324.
4. Run the printed `claude mcp add` command once. In `claude`, type `/mcp`, choose `belay-local`
   and authenticate.

After changing the connector, run `node scripts/connector/build.mjs` and restart the
`supabase_edge_runtime_belay` container.

These aren't `npm run` scripts because scripts in `package.json`, like the root `.gitignore`, count
towards the app's fingerprint: changing either stops over-the-air updates reaching installed apps.

## Turning it on for real (10.3b)

Not done yet. Each step leaves the app working, and nothing can connect until step 5:

1. **Back up:** run the Nightly backup workflow by hand and check it passes.
2. **Merge to `main`.** Phones get the new code over the air, with no Claude row yet because the
   client ID isn't set.
3. **Database:** `npx supabase db push --remote --dry-run`, then without `--dry-run`. From here
   every request passes through the new check, so open the app and confirm it still loads and saves.
4. **Approval page:** turn on GitHub Pages with GitHub Actions as its source, set the GitHub
   variable `APPROVAL_PAGE` to `on`, then run the Approval
   page workflow. It should open at `https://<owner>.github.io/belay/oauth/consent` and say to
   start from Claude.
5. **Sign-in server:** set the Site URL to `https://<owner>.github.io/belay`, turn on the OAuth
   server with the path `/oauth/consent`, and leave dynamic registration **off**. Push only these
   settings, as HOSTED.md describes. The email templates carry codes, not links, so the Site URL
   doesn't affect them.
6. **Register Claude** as a public client (no secret) with the redirect
   `https://claude.ai/api/mcp/auth_callback`, and note its client ID.
7. **Connector:** `node scripts/connector/build.mjs`, then `npx supabase functions deploy mcp`.
8. **App:** set `EXPO_PUBLIC_CLAUDE_CLIENT_ID` in the EAS production environment, then run CI on
   `main` again to send the update with Settings › Claude.
9. **Check by hand** in Claude on the web and on a phone: connect, read, tick something, switch to
   read-only, disconnect. Confirm the steps in Settings › Claude match what Claude shows.

To turn it off again: turn off the OAuth server and delete the `mcp` function. The app carries on
without them.
