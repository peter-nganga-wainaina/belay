# Belay: design

Status: written after Milestone 2, for review. Describes Belay as it is now and what is still
to build. `SPEC.md` is the original brief, `ROADMAP.md` tracks slices, `DECISION-LOG.md`
records the smaller calls, and `HOSTED.md` explains the hosted setup.

## 1. Summary

Belay is a phone app for two people who keep each other accountable. It is for people who
know what they need to do but struggle to start and follow through. In climbing, a belayer
holds the rope so their partner can climb safely; the app plays that part for two users.

It keeps three kinds of items: goals (with a finish line, drawn as a mountain whose camps are
small steps), habits (daily or a few times a week, measured by a forgiving streak) and to-dos.
Every item is shared with the partner or kept private. The app always opens on one clear next
thing, celebrates each thing done, and lets the partner nudge and cheer.

The proposal is a single Expo (React Native) app for iPhone and Android on top of one hosted
Supabase project: Postgres with Row Level Security as the only guard on who sees what, Supabase
Auth for accounts, Realtime for live partner updates, and an Edge Function for push
notifications. Everything that depends on dates runs in each user's own time zone. The two
users get one polished release at the end, then fixes arrive on both phones automatically.

## 2. Background and goals

### The problem

Most to-do and habit apps assume the hard part is remembering. For the people Belay is for,
the hard part is starting, and long lists make that worse. Accountability from one trusted
person helps, but only if it is gentle: guilt makes people quit. The two users may also live
more than 11 hours apart, on different phone platforms, so "today", streaks and reminders must
be right for each of them separately.

### Why build it this way

- **One next thing instead of a list.** Today opens on a single "Up next" card; "Not now"
  moves on without penalty.
- **Goals as climbs.** A mountain with camps makes a big goal feel like a series of small,
  visible steps, and finishing one is a moment worth animating.
- **Privacy by default in the database.** Sharing is per item, and the rules live in Postgres
  so no bug in the app can show the partner something private.
- **Forgiving streaks.** A rest day a week absorbs a missed day; nothing in the app scolds.

### End state

1. Both users use Belay daily, one on iPhone (TestFlight) and one on Android (APK).
2. Each phone shows the partner's shared items within seconds, and never private ones.
3. Streaks are right for two users more than 11 hours apart, including rest days; weekly
   habits sit outside the streak.
4. Completing a camp animates the hiker and confetti and is saved; reordering survives a
   restart.
5. Reminders fire at each user's local time; a nudge or cheer reaches the partner's phone;
   quiet hours are respected.
6. Habits can be written into the device calendar, and the app icon shows whether today's
   habits are done.
7. Light and dark modes match the prototype.
8. After release, app fixes reach both phones without reinstalling.
9. The data is backed up nightly, and a restore has been tested.
10. The repository can be made public without exposing either user's data or any secret.

### Success criteria

| Criterion                  | Measure                                                                                                  |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| Privacy holds              | Database tests prove neither the partner nor a signed-out caller can read a private row, for every table |
| Partner updates feel live  | A shared change appears on the other phone in under 5 seconds                                            |
| Dates are right everywhere | Streak and "today" tests pass for zones from UTC−11 to UTC+14                                            |
| Daily use                  | Both users open the app on at least 5 days a week in the first month                                     |
| Running cost               | Under $5 a month, excluding the Apple Developer Program                                                  |
| Recovery                   | A backup is restored into a fresh database at least once before release                                  |

### Non-goals

- More than two people in a partnership, or more than one partnership per user.
- Habits linked to goals.
- Expense tracking.
- A web app for users. The web build stays a development preview.
- Strangers signing up. v1 is for its two users, which is why the Free plan and a Gmail sender
  are enough; sharing more widely is a later step (see Risks).

## 3. Proposed design

Belay is one TypeScript codebase that runs on both phones, and one hosted Supabase project that
holds everything shared between them. The phones talk to Supabase directly with each user's
own sign-in token; there is no server of our own in between. Postgres decides what each user
may see, so the partner's phone simply asks for rows and gets back only the shared ones. Three
small pieces sit around that core: a function that sends push notifications, a nightly job
that backs the database up, and the Expo services that build the app and ship fixes to it.

![One Expo app on two phones talks to one Supabase project; privacy is enforced in Postgres](img/architecture.svg)

1. **Sign in.** A user signs up or signs in with email and password. Supabase Auth returns a
   session, which the app keeps in the phone's secure storage (Keychain or Keystore). Sign-up
   also creates the user's profile row, with their name and time zone.
2. **Code emails.** Auth emails a 6-digit code to confirm a new account or reset a password,
   sent through Gmail. Codes rather than links work in Expo Go, on the web preview and on both
   phones without deep links.
3. **Read and write.** Every screen reads and writes through Supabase's Data API with the
   user's token. Row Level Security filters each query to the user's own rows (and, from
   Milestone 3, the partner's shared ones). Changes that must follow rules, such as completing
   or reordering camps, go through SQL functions that check the rules inside one transaction.
4. **Live partner updates (Milestone 3).** When a shared row changes, Supabase Realtime tells
   the partner's phone, which refetches. Realtime applies the same row rules, so private rows
   never travel.
5. **Push notifications (Milestone 4).** A nudge, a cheer or "partner finished X" is written
   as an activity row. A database webhook calls the Notify Edge Function, which looks up the
   partner's push tokens and sends through the Expo Push API, respecting quiet hours. Daily
   habit reminders are scheduled on the phone itself and need no server.
6. **Nightly backup (slice 2.9e).** A scheduled GitHub Actions job dumps the database,
   encrypts the dump and stores it in a private S3 bucket using a key that can only add files.
7. **Builds and updates (Milestone 6).** EAS builds the iPhone and Android apps once, for the
   release. After that, every green push to `main` publishes an EAS Update, and both phones
   download the new JavaScript the next time they open.

### Key boundaries

- **Postgres owns the rules.** Who may see a row, the camp-order rules, streaks and rest days
  are all in SQL, tested with pgTAP. The app never filters for privacy itself.
- **Screens depend on interfaces, not Supabase.** Each area (auth, habits, goals, tasks,
  profile, streaks) has a TypeScript interface, a Supabase implementation and an in-memory
  fake. One contract test suite runs against both, so the fake cannot drift from the real
  thing, and screen tests run fast without a database.
- **Time zones live in data.** Each user's IANA time zone is stored on their profile, and every
  "day" is computed in the item owner's zone: in SQL for streaks and logging, in TypeScript
  for what Today shows.
- **The phone owns reminders, calendar and icon.** These run on the device and work offline.

## 4. Components

### 4.1 App shell and screens

**Job:** give each user four tabs (Today, Goals, Together, Settings) and the sheets that open
from them (add, edit, camp, streak), looking and moving like `prototype.html` in light and
dark mode.

Expo Router maps files in `src/app` to routes; sheets are native form sheets. A small set of
shared components carries the look: the 3D press button, check rows, choice chips, steppers,
the progress ring, the streak pill and the flame strip. Theme tokens (maroon, cocoa, flame,
Lexend) live in one palette with a dark variant. Motion uses React Native's built-in
`Animated` plus `react-native-svg`, and respects the system's reduce-motion setting. Haptics
arrive with the polish milestone. Alternatives: Appendix A.4.

### 4.2 Domain and data layer

**Job:** let screens read and change data without knowing it lives in Supabase, keep the app
responsive on a slow connection, and keep one user's cached data from ever showing for
another.

Each area has a repository interface (`HabitsRepository`, `GoalsRepository` and so on), a
Supabase implementation, and an in-memory fake that follows the same rules. A shared contract
test suite runs against the fake in unit tests and against local Supabase in integration
tests. TanStack Query caches server data under keys that include the user's id, and ticks are
applied optimistically and rolled back if the server refuses. Business rules that don't need
the database, such as what Today shows or how Up next is ordered, are plain functions with
their own tests.

### 4.3 Database

**Job:** store every item, enforce who may see and change it, and hold the rules that must
never be broken by a buggy client.

Tables: `profiles`, `tasks`, `habits`, `habit_logs`, `goals`, `goal_steps`, `rest_days`, and
from Milestones 3 and 4 `partnerships`, `activity`, `reactions` and `push_tokens`. Every table
has Row Level Security. Access is written out per table: signed-out callers can only read,
which shows them nothing; signed-in users get exactly the operations the app uses; updates are
granted column by column, so for example a habit's repeat pattern can't change after it is
created. Changes that must keep an invariant (creating a goal with its first camp, completing,
adding, moving or removing camps, archiving a habit, refreshing the streak) are SQL functions
that check ownership and rules in one transaction. Migrations are plain SQL files, tested with
pgTAP and linted in CI.

### 4.4 Today and Up next

**Goal:** show one clear next thing, and the rest of the day underneath it.

Up next orders open daily habits by reminder time, then weekly habits still short of their
target, then the current camp of each goal, then open to-dos. "Not now" rotates to the next
item without recording anything. Below the card, Today lists every daily habit, a "This week"
section for weekly habits, the next camp of each goal, and to-dos. All of it is computed in the
user's own time zone, from the same cached data the rest of the app uses.

### 4.5 Goals and the mountain

**Goal:** make a big goal feel like a climb of small, visible steps.

Each goal stores a seed, so its mountain (ridge, trees, switchback trail, camp positions) is
drawn the same way every time from geometry ported from the prototype. The current camp is the
lowest one not done. Camps can be inserted as the next one, after any camp, or last; camps not
yet done can move or be removed; done camps are fixed, and nothing moves below the current
camp. These rules live in SQL functions, so two phones can't break them. Finishing a camp walks
the hiker to the next one and then bursts confetti; finishing the last reaches the summit.

### 4.6 Streaks and rest days

**Goal:** reward consistency without punishing a single missed day.

A day counts when every daily habit active that day was done, in the owner's time zone. Each
user has a number of rest days per week (one by default, changeable in Settings); a missed day
uses one automatically instead of breaking the streak. Weekly habits ("3 times a week") are
counted against their weekly target and never affect the day streak. The streak is computed
by a SQL function the app calls when Today opens; it inserts any rest days it uses, so the
history stays stable. Alternatives: Appendix A.5.

### 4.7 Accounts

**Job:** let each user create an account, prove they own the email, sign in, and recover a
forgotten password, from Expo Go, the web preview or an installed app.

Email and password, with a 6-digit code emailed to confirm sign-up and to reset a password.
Passwords need at least 10 characters. Sessions are kept in the phone's secure storage, split
into chunks because Keychain entries can fail above about 2 KB. Signing in with Apple or Google
can be added later. Alternatives: Appendix A.3.

### 4.8 Partnership and Together (Milestone 3)

**Goal:** let two users see each other's shared progress live, and never anything private.

One user creates an invite code in Settings and the other enters it; that creates the
partnership (at most one per user). From then on the partner gets read access to rows marked
shared, and to the camps and habit logs of shared items, through Row Level Security policies
that join through `partnerships`. The Goals tab gains a Mine / Partner's switch; private goals
show only as a count. Together shows both users' streaks and today's progress, Nudge and Cheer
buttons, shared goals, and an activity feed with hearts. Realtime subscriptions refetch when
the partner changes something, so updates appear within seconds.

![A shared change reaches the partner within seconds; a private one never leaves Postgres](img/partner-visibility.svg)

1. The user ticks a habit. The write goes through the Data API with their token, and Row Level
   Security checks they own the habit.
2. The habit is shared, so the partner's Realtime subscription is told a row changed. A private
   habit's change fails the partner's read policy, and no event is sent.
3. The partner's phone refetches its Together and Today data; the same read policy decides
   what comes back.
4. If the tick finished the user's habits for the day, an activity row is written, which the
   partner sees in the feed and may heart.

### 4.9 Notifications (Milestone 4)

**Goal:** remind gently at the right local time, and carry nudges and cheers to the partner.

Habit reminders and the evening check-in ("Just 5 minutes counts", 8pm by default, only if
habits are still open) are scheduled on the phone with `expo-notifications`, so they work
offline and fire in the phone's own time zone. Each phone registers its Expo push token in
`push_tokens`. A nudge or cheer inserts an activity row; a database webhook calls the Notify
Edge Function, which checks the partner's quiet hours (10pm to 7am local by default) and sends
through the Expo Push API. Alternatives: Appendix A.6.

### 4.10 Device integration and polish (Milestone 5)

**Jobs:** put habits in the device calendar, make the app icon show whether today's habits are
done, and finish the celebrations, empty states and dark mode.

`expo-calendar` writes habit events (recurring daily) and one-off events for camps and to-dos.
The icon switches between a bright and a faded variant, using alternate icons on iOS and
activity aliases on Android. An icon can only change when app code runs, so an evening
background task updates it. Celebrations: a haptic and confetti on each completion, a
full-screen streak moment when the day's habits are all done, and a summit celebration when a
goal is finished.

## 5. Testing

The riskiest promises are privacy, dates and rules that two phones could race on, so most
testing effort goes there, at the lowest level that can prove each one.

| Layer                  | What it proves                                                                                                                             | Runs                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| Database (pgTAP)       | Row Level Security for owner, other user and signed-out caller on every table; camp rules; streaks and rest days across time zones; grants | Every push, in CI                                                |
| Contract tests         | Each repository behaves the same on the in-memory fake and on real Supabase                                                                | Fake: every push. Real: every push, against local Supabase in CI |
| Unit tests             | Pure rules: Up next order, Today sections, mountain geometry, date maths, streak views                                                     | Every push                                                       |
| Screen tests           | Whole flows through the real route tree with fakes: sign-up, add and edit, ticks, camps, settings                                          | Every push                                                       |
| By hand in the browser | Each slice at phone width, against local Supabase, and against the hosted project when it matters                                          | Every slice                                                      |
| By hand on phones      | Notifications, calendar, icon, Keychain and Keystore, Realtime between two devices, dark mode                                              | Milestones 4 to 6                                                |

How we avoid fooling ourselves:

- **Test first, and prove each test can fail.** Every new test is written before the code, seen
  red, then green; guards are broken on purpose to confirm a test notices.
- **Fakes follow the real rules,** and the contract suite fails if they drift.
- **Tests never touch the hosted project.** They create throwaway users in a local database.
- **Time-dependent tests pin the zone and the clock** or use zones that make the answer
  certain (UTC+14 against UTC−11), so a test can't pass only at certain hours.
- **Two-device behaviour is checked on two real devices** before release; the fakes can't prove
  Realtime timing or push delivery.

## 6. Infrastructure and operations

| Area                   | Choice                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Infrastructure as code | Database: SQL migrations in the repo, sent with `supabase db push`. Auth settings: pushed from a config that declares only them (see `HOSTED.md`). AWS backup bucket and its key: a small script or CloudFormation template in the repo.                                                                                                                                              |
| Compute                | None of our own. Supabase runs Postgres, Auth, Realtime and the Edge Function; GitHub Actions runs CI and the nightly backup; Expo runs builds, updates and push.                                                                                                                                                                                                                     |
| Scheduling             | Nightly backup: GitHub Actions cron. Reminders and the evening icon update: on the phone.                                                                                                                                                                                                                                                                                             |
| Environments           | Local Supabase in Docker for development and every test; one hosted project for the two users. No staging: with two users and a tested pipeline, a second hosted project would cost attention without catching much.                                                                                                                                                                  |
| Deployment             | App code: CI on every push to `main`; EAS Update publishes after release. Database: migrations pushed by hand after CI passes, so no Supabase token lives on GitHub.                                                                                                                                                                                                                  |
| Monitoring             | Supabase's security and performance advisors after every migration; auth and Postgres logs when something fails; a failed nightly backup fails its GitHub workflow, which emails the owner.                                                                                                                                                                                           |
| Failure handling       | The app shows a clear message and a Try again button when a load fails, and rolls back a failed tick. A Free project pauses after 7 days without use; daily use and the nightly backup keep it awake, and Restore in the dashboard wakes it.                                                                                                                                          |
| Security               | Row Level Security on every table; access granted per table and per column; signed-out callers see nothing; the publishable key is the only key in the app; the secret key, database password, SMTP password and AWS key live only in their own dashboards or GitHub secrets; sessions in Keychain or Keystore; the repo carries no personal data and is scanned before every commit. |
| Cost                   | Supabase Free, GitHub Free, Expo Free, Gmail: $0. S3: cents a month. Apple Developer Program: $99 a year, for TestFlight.                                                                                                                                                                                                                                                             |

## 7. Milestones and preparation

Milestones follow the spec's order, which was agreed: the two users start using Belay together
only at the end, in one release. Each milestone is cut into small slices (`ROADMAP.md`), each
tested, checked in the browser and pushed with CI green.

| Milestone                            | What it delivers                                                                                                                          | Read before starting                                                                                  | Set up                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1. Setup ✅                          | Expo app, tabs, theme, Lexend, components, CI, EAS config                                                                                 | Expo Router docs                                                                                      | Expo account                                                                             |
| 2. Solo, end to end ✅ (except 2.9e) | Accounts, all items and their rules, Today, Goals, Mountain, streaks, settings, hosted project                                            | Supabase Row Level Security and Auth guides                                                           | Hosted Supabase project, Gmail app password                                              |
| 2.9e Nightly backup                  | Encrypted nightly copy of the database in S3, and one tested restore                                                                      | `pg_dump` and restore; S3 bucket policies and least-privilege IAM                                     | AWS account with a billing alert; GitHub secrets for the database URL and the AWS key    |
| 3. Two users                         | Invite codes and partnerships, partner read access, Partner's goals, Together tab, activity feed and hearts, Realtime updates             | Supabase Realtime with Row Level Security; policies that join through another table                   | A second test account on the hosted project                                              |
| 4. Notifications                     | Local habit reminders and evening check-in, push tokens, Notify Edge Function for nudge, cheer and partner completions, quiet hours       | `expo-notifications`; Expo Push API; Supabase Edge Functions and database webhooks                    | Push credentials through EAS (APNs key for iOS, FCM for Android)                         |
| 5. Device integration and polish     | Calendar events, dynamic app icon with an evening background task, haptics, celebrations, empty states, dark mode QA                      | `expo-calendar`; iOS alternate icons and Android activity aliases; background tasks on both platforms | A development build (Expo Go can't change icons)                                         |
| 6. Ship                              | `expo-updates`, real bundle id, iPhone build to TestFlight, Android APK, both users onboarded, then automatic updates on every green push | EAS Build, Submit and Update; TestFlight internal testing                                             | Apple Developer Program; EAS secrets for the hosted URL and key; where the APK is hosted |

**What not to set up.** No server of our own (Supabase and Expo cover it). No staging project
(see section 6). No Redux or Zustand (TanStack Query plus screen state is enough so far). No
analytics or crash-reporting service in v1; for two users, asking each other is faster. No
Terraform for a single bucket. No custom email domain until the app is shared beyond its two
users. No App Store or Play Store listing for v1.

## 8. Risks and open questions

| Risk                                                      | Impact                                  | Mitigation                                                                                                                            |
| --------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| A policy mistake shows the partner a private item         | Breaks the core promise                 | Every policy has owner, partner and signed-out pgTAP tests; schema-wide tests catch new tables; the advisor runs after each migration |
| Dates wrong for one user, 11+ hours apart                 | Wrong streaks, reminders at night       | Days computed from each owner's stored zone, in SQL and TypeScript; tests use UTC+14 and UTC−11                                       |
| The Free project pauses or Supabase changes the Free plan | App stops working until someone notices | Daily use and the nightly backup keep it awake; backups allow a move to a new project or plan                                         |
| Data lost by a bad migration or mistake                   | History gone; Free has no backups       | Nightly encrypted S3 backup with a tested restore; migrations tested locally first                                                    |
| Gmail stops sending (app password revoked, limits)        | No one can sign up or reset a password  | Errors show in auth logs; switching sender is a settings change (Resend with a domain)                                                |
| The iOS icon change shows a system alert                  | The icon feature feels broken           | Investigate early in Milestone 5; fall back to a notification badge if the alert can't be avoided                                     |
| Push credentials or quiet hours are wrong                 | Nudges don't arrive, or arrive at night | Test on both real phones; quiet hours computed in the receiver's zone and unit-tested                                                 |
| A secret or personal detail lands in the repo             | Can't make the repo public              | Secrets only in dashboards and GitHub secrets; a privacy scan of every commit; a full history scan before going public                |
| Slow connection for one user                              | Laggy ticks                             | Optimistic updates, a nearby region, small payloads; Realtime refetches only what changed                                             |

### Open questions

1. **Signing up again with a registered email** on the hosted project: does it say so, or hide
   it? Still to try; if hidden, the app needs a message explaining what to do.
2. **Should future migrations reach the hosted project automatically** from CI? Today it is by
   hand, to keep a Supabase token off GitHub.
3. **Where the Android APK lives** for self-updates, since the repository is private: EAS, or a
   separate public repository.
4. **Should the dynamic icon be tried early,** as a small proof of concept during Milestone 3,
   since it is the least certain feature? That would bend the agreed order slightly.
5. **Backup retention:** how many nightly copies to keep (30 is the proposal).
6. **Apple and Google sign-in:** worth adding before release, or later?

## Appendix A: Alternatives considered

### A.1 Backend

**Chosen:** Supabase (Postgres, Auth, Realtime, Edge Functions) on the Free plan.

- **Firebase (Google):** live sync is excellent, but Firestore is a document store. Streaks,
  weekly targets and camp order are relational rules; they would move into app code or Cloud
  Functions, and Firebase security rules are harder to test than SQL policies. Leaving later
  means exporting a proprietary format.
- **Our own server on AWS (Lambda or Fargate with RDS and Cognito), or Cloud Run with Cloud
  SQL on Google Cloud:** full control, but weeks of work for auth, an API and access checks,
  and an always-on database costs about $12–20 a month once free tiers end.
- **Self-hosted Supabase or PocketBase on a $5 server:** cheap, but updates, backups and
  security become our job.

Supabase is plain Postgres underneath, so moving away later is a dump and restore.

### A.2 Plan and region

**Chosen:** Free plan, Central EU (Frankfurt).

- **Pro ($25 a month):** daily backups and no pausing. For two light users, our own nightly
  backup covers the first and daily use avoids the second.
- **Other regions:** the region was chosen for the user with the slower connection; the other
  candidates were further from them on the network, and Frankfurt is still fine for the other
  user. Moving region later means a new project and a data move.

### A.3 Sign-in

**Chosen:** email and password, with 6-digit codes for confirmation and password reset.

- **Magic links (the spec's first idea):** links don't reliably open the app in Expo Go or the
  web preview, and need deep-link setup on each platform.
- **Apple and Google sign-in:** smoother on phones, but need developer-account setup and don't
  work in the web preview. Possible later (open question 6).

### A.4 App framework, motion and state

**Chosen:** Expo with React Native and TypeScript; React Native `Animated` with
`react-native-svg`; TanStack Query, no global state store.

- **Native Swift and Kotlin:** best platform feel, but two codebases for two users.
- **Flutter:** one codebase too, but loses Expo's managed builds, over-the-air updates and Expo
  Go.
- **Reanimated (the spec's suggestion):** smoother complex gestures, but the hiker walk and
  confetti run well with the built-in API and one dependency fewer. Revisit if motion stutters
  on a real phone.
- **Zustand (in the spec):** not needed yet; server data lives in TanStack Query and the rest
  is screen state.

### A.5 Streaks

**Chosen:** a SQL function, called when Today opens, that walks back from today in the
owner's zone and records any rest days it uses.

- **Computed in the app:** would duplicate date rules in TypeScript and couldn't be trusted
  by the partner's phone.
- **A nightly job that stores streaks:** needs a scheduler per time zone and can be a day stale.
- **A view recomputed on every read:** simple, but rest days would never be recorded, so
  history could change as settings change.

### A.6 Reminders and push

**Chosen:** local notifications for reminders; an Edge Function with the Expo Push API for
partner events.

- **Server-scheduled reminders:** need a scheduler that knows every user's zone; local ones
  work offline and fire in the phone's zone.
- **Firebase Cloud Messaging and APNs directly:** more setup per platform for no gain; Expo
  Push wraps both.
- **OneSignal or similar:** another account and SDK for two users.

### A.7 Email sender

**Chosen:** custom SMTP through Gmail with an app password.

- **Supabase's built-in sender:** on the Free plan its emails can't be edited and carry only a
  link, so the code screens would never get a code; also limited to a few emails an hour.
- **Pro plan:** allows editing the emails, but the built-in sender stays rate-limited.
- **Resend with a domain (about $10 a year):** the best deliverability and a neutral sender
  address; the natural next step if Belay is shared more widely.
- **A separate Gmail account:** keeps the owner's address off the emails; the owner preferred
  their own.

### A.8 Backups

**Chosen:** a nightly GitHub Actions job that dumps, encrypts and uploads to a private S3
bucket with an add-only key.

- **Pro plan backups:** $25 a month.
- **A private GitHub repository for the dumps:** free, but GitHub keeps artifacts about 90
  days, and the key that writes them could also read them.
- **AWS Lambda or Google Cloud Scheduler with Cloud Run instead of GitHub Actions:** keeps the
  job inside the cloud account, but adds a function, a role and a schedule to maintain, where
  GitHub Actions is already set up.
- **Google Cloud Storage or Azure Blob instead of S3:** equivalent; S3 was the owner's choice.

### A.9 Distribution and updates

**Chosen:** one release: TestFlight for iPhone, an APK for Android, then EAS Update on every
green push, and an Android self-update for native changes.

- **App Store and Play Store listings:** review, store assets and an account-deletion screen,
  for two users.
- **Interim builds during development:** rejected; the users start together at the end.

### A.10 How the app reaches data

**Chosen:** the app talks to Supabase directly, with Row Level Security as the guard.

- **Our own API in front of Postgres:** a second place for access rules, more code and a
  server to run; useful only if logic outgrows SQL functions and Edge Functions.

## Appendix B: Technology map

| Need                          | Chosen                                       | Main alternative              | TL;DR                                                                       |
| ----------------------------- | -------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------- |
| One app on iPhone and Android | Expo, React Native, TypeScript               | Native Swift and Kotlin       | One codebase, managed builds, over-the-air updates                          |
| Navigation                    | Expo Router                                  | React Navigation directly     | Routes are files; sheets are native                                         |
| Drawing and motion            | `react-native-svg`, `Animated`               | Reanimated, Skia              | Enough for the mountain, hiker and confetti, with fewer dependencies        |
| Server data in the app        | TanStack Query                               | Redux, Zustand                | Caching, refetching and optimistic updates built in                         |
| Database                      | Postgres (Supabase)                          | Firestore                     | Relational rules, SQL policies, easy to leave                               |
| Who sees what                 | Row Level Security                           | Checks in an API server       | One place, enforced for every client, tested in SQL                         |
| Accounts                      | Supabase Auth, email and password with codes | Magic links; Apple and Google | Works in Expo Go and the web preview                                        |
| Live partner updates          | Supabase Realtime                            | Polling                       | Seconds, not minutes, with the same row rules                               |
| Push                          | Edge Function and Expo Push API              | FCM and APNs directly         | One call covers both platforms                                              |
| Reminders                     | `expo-notifications` local schedules         | Server-side scheduler         | Offline, in the phone's own time zone                                       |
| Email                         | Gmail SMTP                                   | Resend with a domain          | Free, no domain, easy to swap                                               |
| Backups                       | GitHub Actions to S3                         | Supabase Pro backups          | Cents a month, encrypted, add-only key                                      |
| Builds and updates            | EAS Build and EAS Update                     | Building locally              | Cloud builds and JavaScript updates without reinstalling                    |
| CI                            | GitHub Actions                               | None                          | Typecheck, lint, format, unit, database and integration tests on every push |
| Database tests                | pgTAP                                        | Testing only through the app  | Proves policies and functions directly                                      |

| Goal                                           | Family of methods                         | TL;DR                                                                                                |
| ---------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Draw a goal's mountain the same way every time | Seeded procedural generation              | A stored seed drives a random generator for the ridge, trees and camp spots                          |
| Pick one next thing                            | Ordered queue with rotation               | Fixed priority (habits, weekly habits, camps, to-dos) and "Not now" moves to the next                |
| Count a forgiving streak                       | Backward walk over days with an allowance | From today back, a day counts if complete or covered by a rest day, using at most N rest days a week |
| Keep camp order valid under concurrent edits   | Transactional stored procedures           | Each change locks the goal's rows and checks the rules in one transaction                            |
| Decide "today" for each user                   | Time-zone-aware date arithmetic           | Convert "now" to the owner's IANA zone before taking the date                                        |

### Glossary

- **Camp:** a step of a goal, drawn as a point on the mountain's trail. The current camp is
  the lowest one not done.
- **Rest day:** a day a user may miss without breaking their streak; one a week by default.
- **Row Level Security (RLS):** Postgres policies that decide, per row, who may read or change
  it.
- **Publishable key:** the public Supabase key built into the app; it grants nothing beyond
  what the policies allow.
- **Edge Function:** a small TypeScript function that Supabase runs on demand.
- **EAS:** Expo Application Services, which build the apps and publish updates.
- **Contract test:** one test suite run against both a fake and the real implementation, so
  they behave the same.
- **pgTAP:** a testing framework for Postgres.
