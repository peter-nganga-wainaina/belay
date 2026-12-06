# Belay

Shared goals, habits and to-dos for two users. The product spec is `SPEC.md` and the visual reference is `prototype.html`.

## Privacy rule for this repo

This repo must never contain personal information about the real people who use the app.

- Refer to people only as "the user", "users", "the partner", or "user A / user B".
- Never write real names, relationships, locations, health details or other personal context into any committed file: code, comments, docs, roadmaps, commit messages, test fixtures, seed data or sample content.
- The owner may share personal context in conversation to explain a requirement. Use it to make better decisions, then write down only the requirement itself (for example "users may be 11+ hours apart in time zones"), never the context behind it.
- Sample and seed data use neutral placeholders (names like Alex and Sam, generic goals like "Apply to grad school").
- Before every commit, check the diff for personal details and remove them.

## How work is done: milestones, slices, small changes

- Plan before building. New work becomes a milestone in `docs/ROADMAP.md`, split into slices.
  Each slice is small, testable on its own and leaves the app working. Add the slices to the
  roadmap, and commit that, before the first slice starts.
- Build one slice at a time. Each slice is one small change (a few small commits at most), with
  its tests, and every check passing (`npm run check`) before it is committed.
- Commit and push each slice when it's done, then start the next. Never batch several slices
  into one commit or one push.
- Mark the slice ✅ in the roadmap as it lands, and log decisions made along the way in
  `docs/DECISION-LOG.md`.
- A slice that turns out large is split further when reached (2.2b into 2.2b1 and 2.2b2, say).
