# Habit tracker and yearly planner

A personal habit tracker that grew into a yearly planner. You tick habits, log
water, sleep, steps and workouts, pin goals to a vision board, and earn points
and levels. It works offline, keeps your data on your own devices, and syncs a
permanent copy to a private GitHub repository. The year can be switched, so the
same planner works for 2027, 2028 and on.

- **Live app:** https://habit-tracker.lc-habit-tracker.workers.dev
- **Code:** this repository (public). **Data:** a separate private repository,
  `habit-data`.
- **Built with:** plain HTML, CSS and JavaScript in the browser (no framework).
  Everything after the browser is Python: the sync server and the data
  pipeline.
- **Why it exists:** I wanted a planner that works offline and keeps my data
  under my control. I'm also using it to learn, one step at a time, how data
  flows, how it is stored, and as much data engineering as a project this size
  allows. Learning matters more than speed.

Contents: [What it does](#what-it-does) · [How it is built](#how-it-is-built) ·
[Data](#data) · [Sync and security](#sync-and-security) ·
[Data pipeline](#data-pipeline) · [Run it yourself](#run-it-yourself) ·
[Tests](#tests) · [Release and deploy](#release-and-deploy) ·
[Folders](#folders) · [ACID](#acid) · [History](#history) ·
[Status and what's next](#status-and-whats-next)

## What it does

### First visit
A welcome window asks for your name and, if you like, a word for the year. The
greeting and the page title use the name.

### Pages
On wide screens (900px and up) a sidebar leads to the 7 pages. On phones a bar
along the bottom does the same.

| Page | What you do there |
|---|---|
| **Today** | The top is a greeting panel over a real looping nature video, a different place for each day of the week (Monday a beach, Tuesday a forest, and so on). The video starts dim and comes to full light and colour as you tick habits, and a gold ring round the orb fills with today's progress ("2/4 done today"). If the browser already allows location, it also shows the local weather (rain, snow, fog or storms appear in the scene) and follows the real sunrise and sunset. The panel also shows the word of the year, the day streak, your level and points, the year switch, the time-of-day tint (dawn, day, evening, night), a play/pause button for the video (it starts as a still photo if the device asks for less motion) and the week as a strip of seven days: each disc fills as you tick habits, complete days turn gold and join into one bar, and small coloured pips show which habits were done. Below it: **AI suggestions** from Claude, new each morning, afternoon and evening (2–3 short tips based on your trackers; can be turned off in Settings); **Today's habits** as cards (All / To do / Done); a tray of habits you aren't tracking now (drag cards between the two); and "A line about today", a daily note |
| **Health** | **Water** (tap the glass to add one), **Sleep** (drag the dial, 0–12 hours), **Steps** (+1,000, and a little man who walks to the flag and is always up to something), **Workouts** (type and length, with a weekly goal) and **This week** (sleep and water bars). You set the goals in Your planner |
| **Vision board** | A felt pinboard, one per year. Pictures are pinned like instant photos, with tape and a handwritten caption, and are never cropped. Words are pinned paper notes. You can add cards, edit them, change their size (small, medium, large) or colour, drag to reorder, and remove them with Undo. An empty board offers ideas to start from |
| **Calendar** | The week, habit by habit: tick past days, mark rest days |
| **Insights** | Two tabs, each over 4 weeks, 12 weeks or 1 year (it opens on 1 year). **Habits** covers all the habits you're tracking, or one of them (habits set aside are left out until you track them again). Picking one habit shows the same view whatever the habit is: what stands out in plain sentences, where your days went (done, rest, missed), the last 4 weeks, how fast you get back after a miss, the week by day, longest streaks, the time of day you tick, habit strength and the year. A habit that logs time gets extra cards for its minutes. **Health** has separate insights for sleep, water, steps and workouts, because each means something different. "Preview with sample data" shows the habit charts before you have data |
| **Milestones** | The streak milestones each habit has reached |
| **Settings** | Your planner (name, word of the year, daily goals for water, sleep, steps and workouts), Weather (status and °C / °F), AI suggestions (on / off, and what is sent) and Sync and backup (Sync now, Back up, Restore) |

### Habits
- No habit is permanent. Every habit, including the starting ones (Read,
  Meditate, Learning), can be renamed, recoloured or removed.
  Renaming keeps all of a habit's history. Removing only hides it: add the same
  name again and the app says it is already taken, then lets you bring the old
  habit back (the days it was away don't count as missed) or start fresh with an
  empty one.
- Any habit can log time. Turn it on in the habit's settings and the habit gets
  a minutes log with a dropdown of choices, such as topics for Read.
- Each habit can have up to 2 rest days a week. A rest day keeps the streak
  going.
- Ticking fills the card with the habit's colour and sets off a small burst of
  confetti. A perfect week or a milestone gets a bigger one.

### Points and levels
You get 10 points per habit ticked, 20 per workout, 10 for reaching the water
goal, 10 for the steps goal and 5 for logging sleep. Every 1,000 points is a
level. Points are worked out from the data each time, never stored.

### The look
The whole app uses one colour theme, **olive to teal**: frosted-glass cards,
bold round headings, round shapes and big tap targets. It follows the device's light
or dark mode. The gentle motion (clouds, birds, waves) stops when the device
asks for less motion. [DESIGN.md](DESIGN.md) has every detail.

## How it is built

```
 Browser (your phone or laptop)                 Cloudflare                 GitHub
┌───────────────────────────────┐   POST /sync  ┌──────────────────┐  API  ┌──────────────────────┐
│ Screen  ─ js/app.js           │ ────────────▶ │ Sync Worker      │ ────▶ │ habit-data (private) │
│ Logic   ─ js/state.js, rules  │   app key     │ (Python)         │ token │   data.json          │
│ Storage ─ IndexedDB, js/db.js │ ◀──────────── │ merges changes   │       │   warehouse/ (nightly│
│ Offline ─ service worker      │  all records  └──────────────────┘       │   Parquet + DuckDB)  │
└───────────────────────────────┘                                          └──────────────────────┘
        ▲ Cloudflare serves the app's files from this repository's root
```

Here is what happens when you log 30 minutes of reading:
1. **Screen:** you press Add.
2. **Logic:** `check()` makes sure the change is valid (a real date, minutes
   0–1440, and so on). A bad change is refused whole.
3. **Storage:** the record and an outbox entry are saved together in one
   IndexedDB transaction.
4. **Logic:** totals, streaks and points are worked out again from the records.
5. **Screen:** the page redraws straight away. Nothing waits for the internet.
6. **Sync:** the outbox goes to the Worker. The Worker merges it into
   `data.json` in the private repository and sends every record back, so all
   your devices end up the same.

## Data

### On the device (IndexedDB, `js/db.js`)
There are two stores: `records`, which holds everything below by id, and
`outbox`, which holds changes not sent yet. The record shapes are also listed
at the top of `js/state.js`.

| Record id | What it holds |
|---|---|
| `read`, `meditate`, … (one per habit) | name, order, colour, icon, cue, rest days, whether it logs time, `done` (`{"2026-12-28": true \| "rest" \| false}`), and `gone` once removed |
| `_topics` | the dropdown choices of every habit |
| `_reading-YYYY-MM` | each month's time log: for each day, entries `{h: habit, t: choice, m: minutes, n: note}` |
| `_journal-YYYY` | each year's daily notes |
| `_planner` | name, whether you were welcomed, the year shown, the scene, the word for each year, daily goals |
| `_health-YYYY` | each day's water, sleep, steps and workouts |
| `_vision-YYYY` | each year's vision board cards: text, picture, colour, size, position |

Rules that keep the data honest:
- Totals, ticks, streaks and points are **worked out, never stored**, so they
  can't disagree with the data.
- Dates are `YYYY-MM-DD` text, so they sort correctly as plain text.
- Records link by id, so renaming a choice updates every old entry.
- A deleted record is marked as gone (or set to 0 minutes), never removed.
  That way a device that hasn't synced yet can't bring it back.
- Pictures are shrunk on the device (at most 900px, JPEG) before they are
  saved. They sync inside `data.json`.

### The clean tables (pipeline)
The pipeline turns these records into proper tables: `habits`, `checkins`,
`pauses`, `topics`, `reading`, `notes`, `health` and `workouts`. A row of
`reading` looks like this:

```json
{ "id": "e1", "date": "2026-12-23", "habit_id": "read", "topic_id": "t1",
  "minutes": 30, "note": "Rome fell slowly" }
```

## Sync and security
- The browser never sees the GitHub token. The token is a secret stored in
  Cloudflare and is never written in any file.
- Each device sends an **app key** with every sync, and the Worker accepts only
  requests with the right key. The key is kept in each browser's storage, not
  in the code. You type it once on each device, after pressing "Sync now".
- Someone who opens the link without the key gets an empty planner on their
  own device. They can't see or change your data.
- Conflicts: the Worker tells GitHub which version of the file it read. If
  another device saved in between, GitHub refuses the save, and the Worker
  reads the file again, merges and retries. Changes merge field by field, so
  two devices that tick different days both keep their tick. When two devices
  change the same field, the one that syncs last wins.
- Weather: the app never asks for your location. Only if the browser already
  allows location for the site, it rounds the position to about 1 km and sends
  it to Open-Meteo (free, no account) to get the weather and today's sunrise
  and sunset. The result is kept in that browser's storage and is never synced.
- AI suggestions: at most 3 times a day per device, the app sends a short
  summary (each habit: done today or not, streak, last 7 days; today's water,
  sleep and steps; workouts this week) to the sync Worker, which asks Claude
  (Haiku) with the Claude key it holds as a secret. Journal, vision board, name
  and location are never sent. The tips are kept in that browser's storage and
  never synced.
- These are never committed: the token, the app key, the Claude key and `.dev.vars`.

## Data pipeline
`pipeline/pipeline.py` reads `data.json` and builds the tables above.
It then checks them (real dates, no ticks in the future, minutes 1–1440, known
choices, unique ids) and writes Parquet files, a DuckDB database and a quality
report. GitHub Actions runs it every night at 02:30 UTC
(`.github/workflows/pipeline.yml`) and saves the results under `warehouse/` in
the private data repository. `queries.sql` has SQL to try in DuckDB.

## Run it yourself

1. Clone the repository.
2. In the project folder, run `python3 -m http.server`. Offline mode needs a
   local server (http://); opening the file directly won't work.
3. Open http://localhost:8000/. It uses the same device data and sync as the
   live site in that browser.

Sync is optional. To run your own:
1. Make a private GitHub repository for the data, and a fine-grained token that
   can only read and write that repository's contents.
2. In `worker/`, set three secrets with
   `npx wrangler secret put NAME`: `APP_KEY` (a key you choose),
   `GITHUB_TOKEN` (the token) and `DATA_REPO` (`owner/name` of the data
   repository). For AI suggestions, also `ANTHROPIC_API_KEY` (a Claude API
   key from console.anthropic.com).
3. Publish with `uv run pywrangler deploy`. To run the Worker locally, use
   `uv run pywrangler dev`.
4. In the app, press "Sync now" and type your app key.
5. For the nightly pipeline, add a `DATA_TOKEN` secret in this repository's
   GitHub Actions settings.

## Tests

| What it checks | Command |
|---|---|
| Every page draws without crashing | `node tests/smoke.js` |
| Streaks, rest days, points | `node --test tests/rules.test.js` |
| The checks every change must pass | `node --test tests/state.test.js` |
| No overlapping or cut-off text at 11 widths (320–1920px), in a real browser | `node tests/overlap.js <url>` (needs Playwright; `W=320,390` before it checks only those widths) |
| Habit names (taken, rename, remove, bring back) and tracked-only Insights, in a real browser | `node tests/habits.js <url>` (needs Playwright) |
| Insights for one habit of any kind, and for each health measure, in a real browser | `node tests/insights.js <url>` (needs Playwright) |
| Dragging habits in and out of "Not tracking", at laptop and phone size | `node tests/drag.js <url>` (needs Playwright) |
| The sleep dial and vision cards with a finger, and button sizes, at phone size | `node tests/touch.js <url>` (needs Playwright) |
| The man in the Steps panel: always busy, goes where the steps are | `node tests/steps.js <url>` (needs Playwright) |
| How the Worker merges changes and reads Claude's suggestions | `python3 -m unittest discover worker/tests` |
| Pipeline tables and checks | in `pipeline/`: `uv run python -m unittest test_pipeline` |

## Release and deploy
1. Change the app files in the root (`index.html`, `css/`, `js/`, `sw.js`)
   on a branch. Running the tests above is optional but quick.
2. When the look or the files change, raise the cache name in `sw.js`
   (`habit-tracker-vN`), so phones drop their old offline copy.
3. Merge into `main` with `git merge --no-ff <branch>`, so the branch stays
   visible in the git graph. Push `main` first and the branch once the site has
   updated: Cloudflare builds every pushed branch one at a time, so branches
   pushed together with `main` hold it back. It deploys every push to `main`
   (`wrangler.jsonc`); `.assetsignore` keeps `worker/`, `pipeline/`, `tests/`
   and the docs off the site.
4. The Worker is deployed separately: `cd worker && uv run pywrangler deploy`.
5. Update this README and DESIGN.md with every change.

## Folders

| Path | What's in it |
|---|---|
| `index.html`, `css/styles.css`, `sw.js` | The app, served as it is |
| `fonts/` | Figtree and Gabarito, stored for offline use (SIL Open Font Licence) |
| `media/` | The Today videos, `day1.mp4` (Monday) to `day7.mp4` (Sunday), and a still photo of each (`dayN.jpg`). Free clips from Mixkit (Mixkit Free License), cut to 12-second seamless loops with no sound |
| `wrangler.jsonc`, `.assetsignore` | Cloudflare hosting for the app |
| `DESIGN.md` | How the app looks and behaves |
| `js/app.js` | Screens: drawing, dialogs, buttons, the vision board, the welcome |
| `js/state.js` | The records in memory, every change to them, and `check()` |
| `js/walker.js` | The little man in the Steps panel: his moves and drawing |
| `js/rules.js` | Streaks, rest days, % done, habit strength, points |
| `js/db.js` | IndexedDB: records and outbox |
| `js/sync.js` | Sends the outbox to the Worker and takes back every record |
| `js/backup.js` | Back up (one JSON file) and Restore (adds records back, deletes nothing) |
| `js/dates.js` | Date helpers |
| `js/sample.js` | Made-up data for "Preview with sample data" |
| `js/offline.js` | Registers the service worker |
| `tests/` | Tests: `smoke.js`, `rules.test.js`, `state.test.js`, and in a real browser `overlap.js`, `habits.js`, `insights.js`, `drag.js`, `touch.js`, `steps.js` |
| `worker/` | The Python Worker: `src/entry.py` (`POST /sync` and `POST /suggest`, app key, GitHub), `src/merge.py` (merging), `src/suggest.py` (AI suggestions), `tests/` |
| `pipeline/` | The Python pipeline, its tests and `queries.sql` |
| `.github/workflows/pipeline.yml` | Runs the pipeline every night |

## ACID
ACID is the set of guarantees a database gives. Where each one shows up here:

| Property | Where | How |
|---|---|---|
| Atomicity | IndexedDB, `js/db.js` | A record and its outbox entry are saved in one transaction: both or neither |
| Consistency | `check()` in `js/state.js` | Every change is checked before saving; a bad change is refused whole |
| Isolation | Worker → GitHub, `src/entry.py` | GitHub needs the file's current version; if another device saved first, the Worker reads, merges and retries |
| Durability | Both | A change is saved once the IndexedDB transaction completes, and permanent once the GitHub commit succeeds |

Across devices the system is not ACID. Each device works offline and merges
later; this is called eventual consistency. DuckDB in the pipeline is fully
ACID.

## History
1. ✓ Ticking habits, kept in memory
2. ✓ Keeping data after a reload (IndexedDB)
3. ✓ Checks before every write
4. ✓ IndexedDB transactions
5. ✓ Back up and restore
6. ✓ Works offline; hosted on Cloudflare
7. ✓ Sync through a Python Worker to the private repository
8. ✓ SQL on the data with DuckDB
9. ✓ Data quality checks in Python
10. ✓ Nightly pipeline with GitHub Actions
11. ✓ Dynamic habits: no permanent habits, and any habit can log time
12. ✓ Yearly planner (2026-12-29): sidebar, Today greeting panel, Health,
    vision board, Settings, welcome, points and levels
13. ✓ Vision board that looks like a real pinboard, a new water glass, and the
    year shown syncs between devices
14. ✓ One colour theme, olive to teal, across the whole app
15. ✓ Today over real nature videos, one per weekday; local weather in the scene
16. ✓ Insights for health and journal; AI suggestions on Today (2026-12-31)
17. ✓ One project, no test copy: `worker/`, `pipeline/`, `tests/` (2026-12-31)
18. ✓ Faster (2026-12-31): date labels reuse one formatter each (Insights opens about
    4× faster with a year of data), the body font is WOFF2 (63 KB → 28 KB), and
    the Today photos are about 45% smaller with no visible change

## Status and what's next
Everything works end to end and is live: the app, saving on the device, sync,
back up and restore, and the nightly pipeline.

Known gaps:
- The app key is typed into a plain prompt.
- The app still uses records shaped for the screens; the clean tables exist
  only in the pipeline.
- Pictures are stored inside `data.json`, which grows with each picture.

Ideas not built yet:
- An app lock: a passkey with Face ID or fingerprint, and a PIN as backup.
- More planner pages: Goals, Finances, Content, Monthly reset.
- Pictures as separate files in the data repository.
