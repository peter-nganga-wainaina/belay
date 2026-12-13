# Belay in Claude

```
Claude ──▶ connector (Edge Function `mcp`) ──▶ database rules ──▶ the user's Belay
   │                                             read-only or full access, checked here
   └──▶ approval page (sign in, choose access) ──▶ Supabase's sign-in server
```

## Trying it locally

1. `npm run backend:start`, then `npm run connector:register`. The second registers Claude, saves
   its ID in `.env.local` for Settings and prints the command for step 4.
2. `npm run approval-page`, and leave it running.
3. `npm run web`, and create a local account. Its code arrives at http://127.0.0.1:54324.
4. Run the printed `claude mcp add` command once. In `claude`, type `/mcp`, choose `belay-local`
   and authenticate.

After changing the connector, run `npm run connector:build` and restart the
`supabase_edge_runtime_belay` container.

## Turning it on for real (10.3b)

Not done yet. In this order, so nothing is open before its protection is in place:

1. **Database:** back up, then apply the `claude_access` migration to the hosted project. Check the
   app still works before going on: every request now passes through the new check.
2. **Approval page:** build it with the hosted URL and publishable key, and publish
   `dist-approval/` on GitHub Pages. This needs a workflow, still to be written.
3. **Sign-in server:** in the Supabase dashboard, set the Site URL to
   `https://<owner>.github.io/belay`, turn on the OAuth server with the path `/oauth/consent`, and
   leave dynamic registration **off**. Check first what else uses the Site URL (email links).
4. **Register Claude** as a public client (no secret) with the redirect
   `https://claude.ai/api/mcp/auth_callback`, and note its client ID.
5. **Connector:** `npm run connector:build`, then deploy the `mcp` function.
6. **App:** set `EXPO_PUBLIC_CLAUDE_CLIENT_ID` in EAS, then merge. Until it is set, Settings shows
   no Claude row. Set it before building on a computer with a `.env.local`, or that local ID is
   built in.
   **Updates over the air won't reach installed apps as the branch stands:** its new lines in
   `.gitignore` and new scripts in `package.json` change the app's fingerprint. Either release a
   new version, or first move both elsewhere (a `.gitignore` in the subfolders, scripts run with
   `node` directly) so the fingerprint matches `main` again.
7. **Check by hand** in Claude on the web and on a phone: connect, read, tick something, switch to
   read-only, disconnect. Confirm the steps in Settings › Claude match what Claude shows.

To turn it off again: turn off the OAuth server and delete the `mcp` function. The app carries on
without them.
