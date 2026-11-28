# Hosted Supabase project

How the hosted project is set up, so it can be checked or rebuilt. Its URL and keys are not
in the repo. Tests never run against it.

## Database

Migrations reach the hosted project by hand, after CI passes on `main`:

```bash
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

`npx supabase link --project-ref <ref>` connects a fresh checkout first (the ref is on the
project's settings page). Check afterwards with `npx supabase db advisors --remote`; the
expected warnings are listed in `DECISION-LOG.md` (slice 2.9b).

## Sign-in settings

`supabase config push` pushes every setting in `supabase/config.jsonc`, including ones that
should stay different on the hosted project (the one-second email gap that keeps local tests
fast, connection pool sizes, local URLs). So only these are set on the hosted project:

| Setting                  | Value                                                      |
| ------------------------ | ---------------------------------------------------------- |
| Email confirmation       | Required                                                   |
| Code length              | 6 digits (the app's code fields expect 6)                  |
| Minimum password length  | 10                                                         |
| Authenticator-app 2FA    | Off (the app has no screen for it)                         |
| Sign-up and reset emails | `supabase/templates/confirmation.html` and `recovery.html` |
| Email sender             | Custom SMTP (see below)                                    |

To push them, put a `supabase/config.jsonc` in an empty folder that declares only these
settings, copy the templates next to it, preview, then push:

```bash
npx supabase config push --workdir <folder> --remote=<ref>
npx supabase config push --workdir <folder> --remote=<ref> --yes
```

Without `--yes` it shows what it would change and stops. Settings the file leaves out are
left as they are.

## Email sender

On the Free plan, Supabase's built-in sender sends its own emails, which carry a link and no
code, and they can't be edited. A custom SMTP sender lifts that, so the hosted project sends
through Gmail with an app password (Authentication → Emails → SMTP Settings: host
`smtp.gmail.com`, port 587). The app password lives only in those settings. Switching to
another sender, such as Resend with a domain, means changing those fields; the app and the
templates stay the same.

## Running the app against it

`npm run web` uses the local stack from `.env`. `npm run web:hosted` uses the hosted project,
reading its URL and publishable key from `.hosted.env` (git-ignored; copy them from the
project's API settings). The file is not named `.env.*` because in development Expo loads
every root file starting with `.env` and fails on names it doesn't recognise. Phone builds
will get the same two values from EAS environment variables at release.
