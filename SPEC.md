# Belay: v1 build spec

Belay is a shared goals, habits and to-do app for two users who keep each other accountable. In climbing, a belayer holds the rope so their partner can climb safely; the app plays that role for two users. It is built for people who know what they need to do but struggle to start and follow through. The design priorities are one clear next thing, small steps, gentle accountability from a partner, and rewarding feedback when something gets done.

`prototype.html` in this folder is the visual and interaction reference. Open it in a browser at phone width. Match its look, copy and behaviour unless this spec says otherwise. Its mountain-generation code (`renderPath`) should be ported, not reinvented. The names and items in it are placeholder sample data.

## Users and constraints

- Exactly two users per partnership in v1. The spec calls them "the user" and "the partner".
- The two users may be on different platforms (one on iOS, one on Android). Both are first-class.
- The two users may be in very different time zones, more than 11 hours apart. Every date-based feature must be correct for each user's own time zone.

## Product rules

- **Three kinds of items.** These stay separate (habits do not link to goals in v1).
  - **Goal:** has a finish line. Drawn as a mountain: steps are camps on a switchback trail, the goal is the summit.
  - **Habit:** repeats daily with no end. Measured by streak.
  - **Task:** one-off to-do with an optional due date.
- **Sharing is per item.** Each goal, habit and task is `shared` or private. The partner sees shared items only. Private goals show only as a count ("1 private goal you can't see").
- **One thing at a time.** Today opens on a single "Up next" card (Done / Calendar / Not now). Order: open habits by reminder time, then the current step of each goal, then open tasks. "Not now" rotates to the next item without penalty.
- **Streaks are forgiving.** A day counts when every active habit is done. Each user gets 1 rest day per week (configurable): a missed day uses a rest day instead of breaking the streak. No guilt-inducing copy anywhere.
- **Step order.** New steps can be inserted as the next camp, after any step, or last (default). Steps not yet done can move lower/higher or be removed. Done steps cannot move, and nothing can be moved below the current camp.
- **Partner actions.** Nudge (push notification to the partner), cheer, and heart reactions on the activity feed.
- **Time zones.** A "day" is always in the item owner's time zone. Store each user's IANA time zone and compute days, streaks and reminders from it.

## Stack

- Expo SDK (latest stable), React Native, TypeScript (strict), Expo Router
- `react-native-svg` + `react-native-reanimated` for the mountain, hiker walk, ring and button press states
- `expo-haptics` for taps and completions; a confetti burst (Skia or a small Reanimated particle component)
- Lexend via `@expo-google-fonts/lexend`
- Supabase: Postgres, Auth (email magic link or Apple/Google), Row Level Security, Realtime, Edge Functions
- State: TanStack Query for server data; a small Zustand store for UI state
- `expo-notifications` for local daily reminders and remote push
- `expo-calendar` for writing events straight into the device calendar
- Dynamic app icon via a config plugin (see Milestone 5)
- EAS Build: TestFlight for iOS (needs an Apple Developer account), APK or internal track for Android
- GitHub Actions: typecheck, lint, tests on every push

## Data model (Supabase)

```sql
profiles      (id uuid pk references auth.users, name text, avatar_color text, time_zone text, rest_days_per_week int default 1, created_at timestamptz)
partnerships  (id uuid pk, user_a uuid, user_b uuid, invite_code text unique, created_at timestamptz)  -- max one active per user
goals         (id uuid pk, owner_id uuid, title text, shared bool, seed int, created_at timestamptz, completed_at timestamptz)
goal_steps    (id uuid pk, goal_id uuid, title text, position int, done_at timestamptz)  -- current step = lowest position with done_at null
habits        (id uuid pk, owner_id uuid, title text, minutes int, remind_at time, shared bool, archived_at timestamptz)
habit_logs    (habit_id uuid, day date, created_at timestamptz, primary key (habit_id, day))  -- day in owner's tz
tasks         (id uuid pk, owner_id uuid, title text, due_date date, shared bool, done_at timestamptz)
rest_days     (user_id uuid, day date, primary key (user_id, day))
activity      (id uuid pk, actor_id uuid, kind text, ref_id uuid, text text, created_at timestamptz)
reactions     (activity_id uuid, user_id uuid, primary key (activity_id, user_id))
push_tokens   (user_id uuid, token text, platform text, primary key (user_id, token))
```

RLS: the owner has full access to their own rows. The partner (the other user in the same partnership) has read access to rows where `shared = true`, and to the matching `goal_steps` / `habit_logs`. Activity is visible to both users only when it references a shared item. Reorders update `position` in one RPC that enforces the "no moving below the current camp" rule.

Streaks are computed (SQL function or view): walk back from today in the owner's tz. A day counts if every active habit has a log for it, or a rest day covers it. Auto-insert a rest day when one is available and a day is missed.

## Screens

1. **Today:** greeting and date, streak pill, 7-day flame strip ending in "Today", progress ring for habits, Up next card, then sections: Every day (habits), Next goal steps (one per goal), To do. Rows have a check circle, a lock icon if private, and a calendar button.
2. **Goals:** Mine / Partner's segmented control, goal cards with segmented progress, "New goal".
3. **Mountain (goal detail):** port `renderPath` from the prototype: sqrt-shaped peak with a seeded jagged ridge (seed stored on the goal), snow cap, distant ranges, trees, dashed switchback trail with the walked part solid orange, camps (done = cream with check, current = pulsing orange, locked = translucent with lock), labels under camps, a flag at the summit, and a hiker at the current camp. Completing a step animates the hiker walking to the next camp, then fires confetti. "Add a camp" button. Tapping a camp opens a sheet: "I did it", block time in calendar, Move lower / Move higher, Remove. Night palette in dark mode.
4. **Together:** both users' cards (streak, today's habit progress), Nudge and Send a cheer buttons, shared goals with progress, activity feed with hearts.
5. **Add sheet:** To do / Habit / Goal step / Goal. Fields depend on kind: due date, reminder time, which goal plus "Where on the climb?", first small step. Toggles for Share with partner and Add to calendar.
6. **Settings:** profile, time zone, rest days, notification settings, partner invite code (create or enter), sign out.
7. **Celebrations:** completion = haptic + confetti + "+10 XP". All habits done = full-screen streak screen (flame, number ticking up, week strip, Continue). Goal finished = summit celebration.

## Design tokens

- Colors: maroon `#7d1d3a` (press shadow `#56122a`), cocoa `#7a4b33`, flame `#ff8a1f` (shadow `#cf6409`, used for streaks and the current camp only), ground white / `#17100e` dark, ink `#22140f` / `#f7eee9`, muted `#86726a`, soft surface `#f8f1ed` / `#211714`
- Type: Lexend 400–800
- Buttons: "3D" press style (solid bottom shadow of 4px that collapses on press), 48px minimum height
- Motion: completions and the hiker walk are the main motion. Respect reduce-motion.

## Notifications

- Local: a daily reminder per habit at `remind_at` in the owner's tz. An evening check-in (default 8pm) if habits are still open, with copy like "Just 5 minutes counts."
- Remote (Edge Function → Expo Push API): nudge, cheer, and "partner finished X".
- Respect quiet hours (default 10pm–7am local).

## Milestones

1. **Setup:** Expo app, Expo Router tabs, theme tokens, Lexend, lint/format, GitHub Actions, EAS config. Runs in Expo Go on iOS.
2. **Solo, end to end:** Supabase project, auth, migrations and RLS, all CRUD for goals, steps, habits and tasks. Today, Goals, Mountain and Add sheet working with real data for one user. Streak function. Usable daily by a single user.
3. **Two users:** partnerships and invite codes, partner visibility via RLS, Together tab, activity feed, reactions, Realtime updates.
4. **Notifications:** local reminders, push tokens, Edge Function for nudge, cheer and partner completions.
5. **Device integration and polish:** `expo-calendar` events (habits recur daily); dynamic app icon (bright when today's habits are done, faded with a dot when open). iOS uses alternate icons; some apps switch icons without the system alert, so investigate how. Android uses activity-alias. The icon can only change when code runs, so schedule a background task in the evening. Then celebrations, empty states, dark mode QA.
6. **Ship:** EAS builds. TestFlight for iOS, APK or internal testing for Android.

## Done means

- Both devices show each other's shared items within seconds, and never private ones.
- Streaks are correct for two users in time zones more than 11 hours apart, including rest days.
- Completing a step animates the hiker and persists. Reordering survives a restart.
- Reminders fire at the owner's local time. A nudge reaches the partner's device.
- Light and dark modes both look like the prototype.

## Not in v1

Expense tracking, habits linked to goals, more than two users per partnership, a web app.
