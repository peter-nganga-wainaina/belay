# Roadmap

How the milestones in `SPEC.md` are broken into slices. Each slice is small, testable on its
own, reviewed locally, then committed and pushed with every check passing. Update this file
as slices finish or plans change. Smaller calls made along the way are in
`DECISION-LOG.md`.

Status: ✅ done · 🔨 in progress · ⬜ not started

## Decisions

| Decision                      | Choice                                                                                                                                                                              |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in                       | Email + password. Google and Apple sign-in may be added later.                                                                                                                      |
| Email confirmation at sign-up | Required, by a 6-digit code emailed to the user (works in Expo Go and on web without deep links).                                                                                   |
| Forgot password               | Reset by a 6-digit code emailed to the user, then a new password.                                                                                                                   |
| Password rules                | Minimum 10 characters.                                                                                                                                                              |
| Session storage               | The device's secure storage (iOS Keychain, Android Keystore).                                                                                                                       |
| Supabase                      | Local in Docker for development and tests; a hosted project (owner's personal account) in slice 2.9.                                                                                |
| Hosted project                | Free plan, region Central EU (Frankfurt), chosen for the user with the slower connection. Tests never touch it; only the app and deliberate one-off checks do.                      |
| Email sender                  | Custom SMTP through the owner's Gmail with an app password. The built-in sender can't send our code emails on the Free plan. Resend with a domain if the app is shared more widely. |
| Backups                       | The Free plan has none, so a nightly GitHub Actions job copies the database, encrypted, to a private S3 bucket. It gets AWS access per run (no stored key) and can only add files.  |
| Security                      | Row Level Security on every table, with database tests proving other users can't reach your rows. The secret key never goes in the repo or the app.                                 |
| Implementation order          | Follow the spec's milestones in order.                                                                                                                                              |
| Release                       | One release at the end, when everything planned is in. iPhone via TestFlight (Apple Developer Program), Android via APK.                                                            |
| Updates after release         | Over-the-air updates (EAS Update) on every green push to `main`; Android self-update for native changes from the APK on this repo's GitHub Releases, once the repo is public.       |

## Milestone 1: Setup ✅

| #   | Slice                                          | Status |
| --- | ---------------------------------------------- | ------ |
| 1.1 | Scaffold Expo app with Expo Router             | ✅     |
| 1.2 | Jest, ESLint, Prettier and CI                  | ✅     |
| 1.3 | Theme palette, Lexend and dark mode            | ✅     |
| 1.4 | Text and 3D press button components            | ✅     |
| 1.5 | Tab navigation, screens and add sheet          | ✅     |
| 1.6 | EAS build config, Expo project link and README | ✅     |

## Milestone 2: Solo, end to end ✅

| #     | Slice                                                                             | Status |
| ----- | --------------------------------------------------------------------------------- | ------ |
| 2.1   | Local Supabase, `tasks` table, owner-only RLS, database tests in CI               | ✅     |
| 2.2a  | `profiles` created at sign-up with name and time zone, owner-only RLS             | ✅     |
| 2.2b1 | Auth layer: Supabase wrapper, in-memory fake, one contract test suite run on both | ✅     |
| 2.2b2 | Screens: sign up, confirm code, sign in, sign out; signed-out users kept out      | ✅     |
| 2.2c  | Forgot password                                                                   | ✅     |
| 2.3a  | Tasks data: repository, in-memory fake, one contract run on both, RLS checked     | ✅     |
| 2.3b  | Day logic in the owner's time zone, due labels, profile repository                | ✅     |
| 2.3c  | Tasks on screen: add a to-do, Today › To do, check it off                         | ✅     |
| 2.4a  | Habits data: tables, RLS, logs in the owner's day, repository and contract        | ✅     |
| 2.4b  | Habits on screen: add a habit, Every day section, progress ring                   | ✅     |
| 2.5a  | Goals and steps in the database: tables, RLS, step-rule functions, pgTAP tests    | ✅     |
| 2.5b  | Goals repository, fake and contract tests                                         | ✅     |
| 2.5c  | Goals on screen: Goals tab, new goal and step in the add sheet, Today next steps  | ✅     |
| 2.6a  | Mountain geometry: ridge, camps, trail and hiker spot from the goal's seed        | ✅     |
| 2.6b  | Goal screen: mountain with camps, camp sheet (I did it, move, remove), add a camp | ✅     |
| 2.6c  | Hiker walk and confetti when a camp is done                                       | ✅     |
| 2.7   | Up next card: ordering, Done / Not now rotation                                   | ✅     |
| 2.8   | Streaks: SQL function, automatic rest days, streak pill, 7-day flame strip        | ✅     |
| 2.8b  | Settings: edit name, time zone and rest days per week                             | ✅     |
| 2.8c1 | Edit and delete to-dos: tap a to-do on Today to change or delete it               | ✅     |
| 2.8c2 | Edit habits and archive them, keeping their streak history                        | ✅     |
| 2.8c3 | Rename or re-share goals, and delete them after asking                            | ✅     |
| 2.8d1 | Weekly habits stored (1 to 6 times a week) and kept out of the day streak         | ✅     |
| 2.8d2 | Weekly habits on screen: How often? when adding, "2 of 4 this week" on Today      | ✅     |
| 2.8e  | Better pickers: any reminder time, longer lengths, due dates beyond this week     | ✅     |
| 2.8f  | Rename a camp from its camp sheet (left out of 2.8c3; the owner asked to keep it) | ✅     |
| 2.9a  | Table access written out: signed-out callers can only read (and see nothing)      | ✅     |
| 2.9b  | Hosted project linked and the database sent to it                                 | ✅     |
| 2.9c  | Hosted sign-in settings: sign-up and reset emails, allowed app links              | ✅     |
| 2.9d  | The app pointed at the hosted project (local development stays local)             | ✅     |
| 2.9e  | Nightly encrypted backup to S3, and one test restore                              | ✅     |

Large slices were split further when we reached them. Tables for partners,
activity and push tokens wait for Milestones 3 and 4.

To check at 2.9: signing up with an already-confirmed email is refused locally
(`email_taken`); the hosted project may instead hide whether an email is registered.

To check on a phone (Milestone 6): whether the city search lists zones on iOS and Android.
Where a phone can't list them, typing an exact zone name such as `Europe/Lisbon` still works.

Ideas to fold in: a migration that turns on RLS automatically for every new table.

Tests to add later (found in a coverage review before 2.9):

- What each screen shows when the connection fails: a to-do tick that fails should untick
  again; the Goals list, a goal's mountain and the edit-goal sheet should offer Try again.
- Sign-in edge cases: "Send a new code" on the confirm and reset screens, a password-reset
  request that fails (the built-in email sender's hourly limit), and a saved sign-in that
  can't be read when the app opens.
- Some screen tests come close to Jest's time limit when the machine is busy; find the slow
  ones rather than raising the limit.

## Milestone 3: Two users ✅

| #     | Slice                                                                                                   | Status |
| ----- | ------------------------------------------------------------------------------------------------------- | ------ |
| 3.1a  | Partnerships in the database: invite codes, join, leave, one partner per user, pgTAP                    | ✅     |
| 3.1b  | Partnership repository, in-memory fake, one contract run on both                                        | ✅     |
| 3.1c  | Settings: create or enter an invite code, see your partner, leave the partnership                       | ✅     |
| 3.2a  | Partner read access: shared goals, camps, habits, logs and to-dos; private goals only as a count        | ✅     |
| 3.2b  | Goals tab: Mine / Partner's switch, the partner's mountain read-only                                    | ✅     |
| 3.3a  | Activity and hearts in the database: rows written by the database when shared things are done           | ✅     |
| 3.3b1 | Together data: both users' streak and today's habits, the activity feed and hearts, repository and fake | ✅     |
| 3.3b2 | Together tab: both users' cards, shared goals, activity feed with hearts                                | ✅     |
| 3.3c  | Nudge and cheer buttons, saved as activity (the push itself comes in Milestone 4)                       | ✅     |
| 3.4   | Live updates: the partner's changes appear within seconds (Supabase Realtime)                           | ✅     |

Agreed: the partner sees your streak and today's habit progress counting every habit,
private ones as a number only ("2 private habits"), never their names.

Hosted: Milestone 3's migrations are on the hosted project (pushed 2026-11-28).

## Milestone 4: Notifications 🔨

Read first: `expo-notifications`, the Expo Push API, Supabase Edge Functions and database
webhooks. Set up (owner): push credentials through EAS, an APNs key for iOS and FCM for Android.

Local reminders on the phone, and pushes from the server for nudges, cheers and the partner's
progress. Notifications don't run in a browser, so each slice says how it is checked: unit tests
for the rules, the browser for settings screens, a phone for the rest.

| #    | Slice                                                                                                                                                       | Checked by                                     | Status |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------ |
| 4.1a | Notification settings in the database: reminders on or off, evening check-in time (default 8pm), quiet hours (default 10pm–7am), pgTAP                      | pgTAP                                          | ✅     |
| 4.1b | Settings: a Notifications section for those three; the habit form asks to confirm a reminder inside quiet hours                                             | Browser                                        | ✅     |
| 4.2a | The reminder plan, as plain logic: each habit at its `remind_at`, and the evening check-in only while habits are open, in the owner's time zone             | Unit tests                                     | ✅     |
| 4.2b | Scheduling on the phone: ask permission, schedule the plan behind a thin wrapper, redo it when habits, ticks or settings change                             | Phone (Expo Go)                                | 🔨     |
| 4.3a | Push tokens: the phone registers its Expo push token after sign-in (own rows only, RLS), and removes it on sign-out                                         | pgTAP, unit tests, phone                       | 🔨     |
| 4.3b | Pushes: new activity (nudge, cheer, camp, summit, shared to-do) is posted by the database to the Expo Push API (pg_net), skipping the partner's quiet hours | pgTAP; one real post to Expo with a fake token | ✅     |
| 4.3c | Tapping a notification opens its screen (Together for pushes, Today for reminders); tokens Expo reports as gone are removed before the next push            | pgTAP, unit tests, phone                       | 🔨     |
| 4.4  | Two phones end to end: a nudge reaches the partner's phone (needs the push credentials below)                                                               | Two phones                                     | ⬜     |

Hosted: Milestone 4's migrations are on the hosted project (pushed 2026-11-28).

Agreed (owner, 2026-11-28):

1. **Partner progress pushes:** finished camps, summits and shared to-dos send a push; habit ticks
   don't. They show in the Together feed the next time the partner opens the app.
2. **Quiet hours:** a push during the partner's quiet hours is dropped. It's still in the feed.
3. **A habit reminder inside quiet hours:** the app asks the user to confirm that time when they
   set it; if they confirm, the reminder fires as set.
4. **Cheers:** no limit on their pushes for now.

Phone checks still to do: 4.2b, 4.3a and 4.3c are built and tested with fakes and the local
database, but reminders firing, a phone registering its push token and tapping a notification
haven't been tried on a phone yet. That, and 4.4, need the push credentials and (for Android) a
development build.

Checked in the `expo-notifications` 58 package: remote pushes don't work in Expo Go on Android
(removed in SDK 53), so 4.3 and 4.4 need a development build on Android. Local reminders work
in Expo Go on both.

## Milestone 5: Device integration and polish 🔨

Read first: `expo-calendar` (its legacy API opens the phone's own "New event" form and works in
Expo Go; the new API doesn't yet), iOS alternate icons, Android activity aliases, and
`expo-background-task`. Set up (owner): a development build for the icon slices; Expo Go can't
change app icons.

| #     | Slice                                                                                                                                                                                                                                                                         | Checked by                                     | Status |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------ |
| 5.1a  | Calendar events as plain logic: a habit repeats daily at its reminder time for its length (30 min for any length), a to-do at noon on its due date (the next noon if none or passed), a camp at the next 6pm for 45 min (the prototype's times), all in the owner's time zone | Unit tests                                     | ✅     |
| 5.1b  | Calendar on the phone: the Calendar button on Up next and on each row, "Block time in calendar" on the camp sheet, and "Add to calendar" in the add sheet open the phone's prefilled "New event" form                                                                         | Tests with a fake; phone                       | 🔨     |
| 5.2a1 | Celebrations: a haptic, confetti (left out with reduced motion) and "+10 XP" floating up from each completion                                                                                                                                                                 | Tests, browser; phone for the haptic           | 🔨     |
| 5.2a2 | The streak sheet shows XP earned so far, counted from everything done by `my_xp()`                                                                                                                                                                                            | Tests, browser                                 | ✅     |
| 5.2b  | Full-screen streak screen when every daily habit is done for the day; a full-screen summit celebration when a goal is finished                                                                                                                                                | Tests, browser; phone for the full-screen look | 🔨     |
| 5.3   | Empty states: a card with an icon, a title and the next step for an empty Today, Goals, Partner's goals and Together; sections inside a busy screen keep a one-line note                                                                                                      | Tests                                          | ✅     |
| 5.4   | Dark mode checked screen by screen against the prototype                                                                                                                                                                                                                      | Browser                                        | ✅     |
| 5.5a  | The app icon's state as plain logic: bright when today's daily habits are done (or there are none), faded with a dot while any are open                                                                                                                                       | Unit tests                                     | ✅     |
| 5.5b  | Dynamic icon: a config plugin adding iOS alternate icons and Android activity aliases; the icon switches when the app opens and when habits are ticked                                                                                                                        | Development build, both phones                 | ⬜     |
| 5.5c  | An evening background task updates the icon when the app hasn't been opened                                                                                                                                                                                                   | Development build, both phones                 | ⬜     |

Open questions for the owner, needed before 5.5b:

1. **Switching the icon on iOS shows a system alert** ("You have changed the icon for Belay")
   each time. Some apps avoid it with an undocumented call. That's fine for TestFlight builds but
   could be refused if the app were ever sent to the App Store. Use it, or live with the alert?
2. **Switching the icon on Android** (activity aliases) can briefly close the app, and on some
   launchers it removes a home-screen shortcut. Accept that, or switch only from the evening
   background task, when the app is usually closed?

## Milestone 6: Ship 🔨

Read first: EAS Build (`--local`), EAS Update with the `fingerprint` runtime version, EAS
credentials, GitHub Releases, TestFlight internal testing.

How a change reaches the phones once this is done:

```
push to main ──▶ CI green ──▶ EAS Update ──▶ both phones get the new JavaScript on next launch
tag v1.2.0   ──▶ GitHub runner builds a signed APK ──▶ GitHub Release ──▶ Android app offers "Update"
```

The `fingerprint` runtime version keeps an over-the-air update off a phone whose native code
doesn't match it, so a change that needs native code waits for the next APK (or TestFlight build).

| #   | Slice                                                                                                                                                                   | Checked by                    | Status |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | ------ |
| 6.1 | App id `com.belayapp.mobile` on both platforms; `expo-updates` with the `fingerprint` runtime version; the hosted URL and key set in EAS for builds, not in the repo    | `expo config`, CI             | ✅     |
| 6.2 | Release workflow: a `v*` tag makes the GitHub runner build a signed APK (`eas build --local`, keystore held by Expo) and attach it to a GitHub Release                  | One real tagged run           | ✅     |
| 6.3 | Over-the-air: after CI passes on `main`, publish an EAS Update to the production channel                                                                                | One real run                  | ✅     |
| 6.4 | Android self-update: on launch, compare the installed version with the latest GitHub Release and offer "Update", which downloads the APK; the comparison is plain logic | Unit tests, Android phone     | 🔨     |
| 6.5 | Make the repo public; closed PR #1 stays (checked: only the technical design doc, nothing personal)                                                                     | Release link opens signed out | ✅     |
| 6.6 | Android pushes: Firebase (FCM) credentials in EAS, then 4.4 on two phones                                                                                               | Two phones                    | ⬜     |
| 6.7 | iOS: for now a free build installed from Xcode (reinstalled every 7 days, no pushes); TestFlight once the owner joins the Apple Developer Program                       | iPhone                        | 🔨     |
| 6.8 | Release 1.1.0 to both phones and work through the phone checks left from Milestones 4 and 5                                                                             | Both phones                   | ⬜     |

Set up (owner), each when its slice comes up:

1. **6.2:** done (2026-12-01). An Expo access token saved as the GitHub secret `EXPO_TOKEN` (`gh secret set EXPO_TOKEN`
   in your own terminal), and running `npm run eas -- credentials -p android` once so Expo makes the
   keystore for `com.belayapp.mobile`.
2. **6.5:** done (2026-12-02): the repo is public.
3. **6.6:** a Firebase project with an Android app for `com.belayapp.mobile`. Done (2026-12-01): the
   push key is in Expo's credentials and `google-services.json` is the GitHub secret
   `GOOGLE_SERVICES_JSON_BASE64`; what's left is 4.4 on two phones.
4. **6.7:** for now, Xcode on the Mac and the iPhone in developer mode, then
   `./scripts/ios/install-iphone.sh` (steps in `docs/IPHONE.md`); later, the Apple Developer
   Program for TestFlight.

How to release: change `"version"` in `app.json`, push, then tag it (`git tag v1.2.0 && git push
origin v1.2.0`). A tag with a suffix (`v1.2.0-rc.1`) makes a pre-release that phones are never
offered. Android phones see "Belay 1.2.0 is ready" on Today and download it from the release.

Idea, not decided (owner, 2026-12-01): on Android, the icon turns to a frowning face at about
6pm when the day's habits aren't done, and stays as it is when they are. It needs native code,
so it would ship in an APK (offered through 6.4), not over the air. It replaces the open
questions under 5.5b once agreed.

Privacy pass for going public (2026-11-30): all 81 commits' contents and messages were searched for
personal details and secrets. One test fixture used a time zone on the private list; it's replaced
at `HEAD` but remains in history. Commit authors use GitHub's no-reply address.

## Milestone 7: Belay 1.2 ✅

A home-screen widget on Android, a tidier Settings, and the partner's day on Together.

Agreed (owner, 2026-12-06):

1. **Widget:** Android only for now, the user's own items only. Settings picks which of Today's
   lists it shows: to-dos, habits, next goal steps (to-dos and habits by default; one always
   stays on). It shows what's left today; tapping it opens Belay.
2. **Settings:** a short list (Profile, Notifications, Partner, Home-screen widget), each row
   opening its own page with the settings it has today; Sign out at the bottom.
3. **Partner's day:** a section on Together listing the partner's shared habits and to-dos for
   their own day, read-only. Items stay private unless shared, as now.

| #    | Slice                                                                                                          | Status |
| ---- | -------------------------------------------------------------------------------------------------------------- | ------ |
| 7.1  | Settings as a list of pages: Profile, Notifications, Partner, each with a back link; Sign out on the list      | ✅     |
| 7.2a | The widget's list as plain logic: preferences, what's left today in the user's day, loading it                 | ✅     |
| 7.2b | The widget's layout in light and dark, and preview pictures drawn from it (`npm run widget:preview`)           | ✅     |
| 7.2c | The widget in the app: config plugin, background refresh, Settings › Home-screen widget, redrawn after changes | ✅     |
| 7.3a | The partner's day as data: shared habits, logs and to-dos in their time zone, repository, fake and view logic  | ✅     |
| 7.3b | Together: the partner's day section, read-only, updating live                                                  | ✅     |
| 7.4  | Version 1.2.0, then a tag to build the APK (the widget is native, so it can't arrive over the air)             | ✅     |

7.4 status: `v1.2.0` is released. Settings and the partner's day were checked by hand on an iPhone; the widget still needs its first check on an Android phone.

Phone checks for 7.2: the widget can only be seen on a real Android phone (or emulator) with a
build that has it. Check adding it, resizing it, dark mode, a tick in the app redrawing it, and
the list turning over after midnight.

## Milestone 8: Belay 1.2.1, reminders that get noticed ✅

An Android user reported getting no habit reminders, even one set two minutes ahead. The
reminders did arrive, but only in the notification list: their category was made at Default
importance, which never pops up on screen. And with no exact-alarm permission, Android 12+
only fires them roughly, often well after the set time.

Agreed (owner, 2026-12-12):

1. Reminders pop up on Android. Android won't let an app raise a category's importance once
   made, so reminders move to a new High-importance category and the old one is removed. This
   is JavaScript only, so it reaches phones over the air.
2. Reminders fire on the minute on Android: the exact-alarm permissions are declared. Belay is
   installed from GitHub, not the Play Store, so `USE_EXACT_ALARM` is allowed. Needs an APK.
3. Settings › Notifications gets a "Send a test reminder" button that sends one in a minute
   through the same category, and says what to check on the phone if it doesn't come.

| #   | Slice                                                                                        | Status |
| --- | -------------------------------------------------------------------------------------------- | ------ |
| 8.1 | Reminders pop up: a new High-importance Android category, the old one removed (over the air) | ✅     |
| 8.2 | Reminders on the minute: exact-alarm permissions declared, checked in the Android build      | ✅     |
| 8.3 | Settings › Notifications: "Send a test reminder", arriving in a minute                       | ✅     |
| 8.4 | Version 1.2.1, then a tag to build the APK                                                   | ✅     |

8.4 status: `v1.2.1` is released (12-minute build, with the new exact-alarm check passing). The
pop-up, timing and test button still need their first check on an Android phone, with the
test button.

## Milestone 9: Belay 1.3, freezes you can see and buy ✅

A smaller widget, streak freezes you can see and buy with XP, and XP shown beside the streak,
for the user and the partner. Mockups agreed on the canvas "Belay 1.3 mockups".

Agreed (owner, 2026-12-13):

1. **Widget:** resizable down to 2×2 so it fits beside other widgets. Small (2×2): what's left,
   the streak and the next item. Wider: a short list. 4×3 and taller: the full list, as now.
2. **Freezes:** the free weekly rest days stay. A bought freeze costs 200 XP, at most 2 are held,
   and one is used on a missed day only once the week's rest days are gone. A freeze only
   covers days after it was bought. A covered day (rest day or freeze) shows an ice-blue flame,
   and Today says once that the streak is safe.
3. **XP:** a balance (earned minus spent on freezes) beside the streak on Today. The streak
   screen shows freezes held and sells them.
4. **Partner:** sees the partner's XP balance on Together, as with streaks. Not freezes.

| #    | Slice                                                                                                         | Status |
| ---- | ------------------------------------------------------------------------------------------------------------- | ------ |
| 9.1  | Widget sizes: resizable from 2×2, 4×2 by default, a compact layout when narrow, preview pictures of each size | ✅     |
| 9.2a | Freezes in the database: buying (200 XP, hold 2), the XP balance, the streak using a freeze after rest days   | ✅     |
| 9.2b | Freezes in the app's data: streak rules and fakes, the XP wallet and buying, contract tests                   | ✅     |
| 9.3  | Today: an ice-blue flame for covered days, and a one-off "Your streak is safe" note                           | ✅     |
| 9.4  | XP beside the streak on Today; the streak screen's freezes and "Buy a freeze"                                 | ✅     |
| 9.5  | Together: the partner's XP under their streak                                                                 | ✅     |
| 9.6  | Version 1.3.0: the migration on the hosted project, then a tag to build the APK                               | ✅     |

9.6 status: `v1.3.0` is released (17-minute build, all APK checks passing), and the migration is on
the hosted project. The 2 × 2 widget, freezes and XP still need their first check on an Android
phone and an iPhone.

## Milestone 10: Belay in Claude 🔨

A connector that lets a user ask Claude about their Belay: "What's left today?", "How is my
partner's week going?". Claude connects to a small server on Supabase Edge Functions, signed in
as the user, so the database's own access rules decide what it can read.

Agreed (owner, 2026-12-13):

1. It is a Claude connector, not an AI feature inside the app.
2. Claude can read what the user can see in Belay: their own items, private ones included, and
   what their partner has shared. A partner's unshared items stay out of reach.
3. The user chooses what Claude may do: **read-only** or **full access**. Full access includes
   ticking off things they've done.

Proposed, not agreed yet:

1. **What full access means:** tick and untick, add, and edit the user's own items. Not delete,
   leave a partnership, send a nudge or cheer, buy a freeze, or change settings.
2. **Only Claude can connect.** Claude is registered by hand as the one allowed client, and
   open registration stays off.
3. **The database enforces the choice.** Supabase's sign-in scopes don't limit database access,
   so a connector token could otherwise do anything the user can. The choice is stored per user,
   and rules that check the token's `client_id` apply it to tables and functions alike. Only the
   user's own sign-in can change it, so Claude can't raise its own access.
4. **Where it's chosen:** on the approval page, with read-only preselected, and later in
   Settings. A change applies from Claude's next request.
5. **The partner is told.** Settings › Partner says that a partner can use what is shared with
   Claude. Unsharing stops new reads, but can't remove what is already in a Claude chat.
6. **The approval page** is a small static page on GitHub Pages, since Edge Functions can't
   serve web pages on the default Supabase address.

| #     | Slice                                                                                                                                                      | Status |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 10.1  | Tracer, local only: the server with one tool, "what's left today", signed in as a test user                                                                | ✅     |
| 10.2  | Access in the database, with tests: the stored choice, read-only blocks every change, full access allows only the agreed ones, unshared items never appear | ✅     |
| 10.3a | The approval page: sign in, see what Claude is asking for, choose read-only or full access, allow or deny                                                  | ✅     |
| 10.3b | Hosted: sign-in server on, Claude registered, server deployed; checked by hand in Claude on the web and a phone                                            | ⬜     |
| 10.4a | The remaining reads: goals and steps, habits and streak, to-dos, the partner's shared items and activity                                                   | ✅     |
| 10.4b | Settings: a Claude page to switch between read-only and full access or disconnect, and the note about sharing in Settings › Partner                        | ⬜     |
| 10.5  | Full access in Claude: tick and untick first, then add and edit to-dos, habits, goals and steps                                                            | ⬜     |

To check in 10.3b: that Claude accepts a client registered by hand, and how long access lasts
after disconnecting (tokens last an hour, and Supabase's docs don't say they end sooner).

Milestone 10 status: built on the branch `belay-in-claude`, not merged. 10.1, 10.2, 10.3a and
10.4a are done and tested locally; nothing on the hosted project has changed. Next: 10.4b, 10.5,
then 10.3b (turning it on for real), which needs a deploy workflow for the approval page and
written steps. To try it locally: `npm run backend:start`, `npm run approval-page`, then
`npm run connector:register` and the command it prints.
