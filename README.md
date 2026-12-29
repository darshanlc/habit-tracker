# Habit tracker and yearly planner

A habit tracker that grew into a yearly planner (2027 and on, the year can be
switched): habits, health (water, sleep, steps, workouts), a vision board,
points and levels. It works offline. I'm
building it one step at a time to learn how data flows, how to store it, and as
much data engineering as a project this size allows. Learning matters more than
speed.

The app is plain HTML, CSS and JavaScript, no framework, hosted on Cloudflare (`wrangler.jsonc` in the root; every push to `main` deploys it).
Everything after the browser is Python: a small Cloudflare Worker that saves
to GitHub, and the data work that reads from there.

## Why build my own
- It works offline.
- I control my data and keep it permanently.

## How it works
Screen → Logic → Storage, then back to redraw the screen.

Logging 30 minutes of History:
1. **Screen:** I click Add.
2. **Logic:** checks the entry is valid.
3. **Storage:** saves the record and an outbox entry in IndexedDB, in one
   transaction.
4. **Logic:** reads the records and adds them up.
5. **Screen:** redraws straight away.
6. **Sync:** sends the change to my Cloudflare Worker (Python), which commits
   it to `data.json` in the private repository.

## Data
- Saved now (IndexedDB, `js/db.js`): `records` (one per habit, the topic list,
  each month's reading log, each year's notes, the planner settings, each
  year's health days and vision board) and `outbox` (changes not sent
  yet). The record shapes are listed at the top of `js/state.js`.
- Planned in step 3: separate `habits`, `topics` and `entries`, as below.
- Every habit uses `entries`. Totals, ticks and streaks are worked
  out from them, never stored, so they can't disagree.
- Each habit can have 2 rest days a week, which keep a streak going.
- Dates are `YYYY-MM-DD` text, so they sort correctly.
- Records link by id, so renaming a topic updates every old entry.
- Deleting marks a record `deleted: true`, so another device can't bring it
  back.
- The permanent copy is `data.json` in a separate private repository.
- The browser never sees the GitHub token: it's a secret stored in Cloudflare.
  The app sends an app key with each request, so only my devices can write.
  Neither is ever committed.

An entry looks like this:

```json
{
  "id": "e1",
  "date": "2026-12-23",
  "habitId": "read",
  "topicId": "t1",
  "minutes": 30,
  "note": "Rome fell slowly",
  "createdAt": 1798010000000,
  "updatedAt": 1798010000000,
  "deleted": false
}
```

## Design
See [DESIGN.md](DESIGN.md) for colours, text, layout and behaviour.

## Folders
| Path | What's in it |
|---|---|
| `index.html`, `css/`, `js/`, `sw.js` | The real app, served by Cloudflare at https://habit-tracker.lc-habit-tracker.workers.dev. Copied from `testing/ui-ux-testing/` by `./release.sh`; don't edit them here |
| `wrangler.jsonc`, `.assetsignore` | Cloudflare hosting: serves the root files as they are; `.assetsignore` keeps `testing/`, docs and scripts out |
| `release.sh` | Runs the tests, then copies the test app to the root |
| `testing/` | All testing, one folder per kind |
| `testing/ui-ux-testing/` | The app being built: `index.html` and `css/styles.css` |
| `testing/ui-ux-testing/js/app.js` | Screens: drawing, dialogs, buttons |
| `testing/ui-ux-testing/js/dates.js` | Date helpers (`YYYY-MM-DD` day keys) |
| `testing/ui-ux-testing/js/state.js` | The records in memory, and every change to them |
| `testing/ui-ux-testing/js/db.js` | Saves records and the outbox on the device (IndexedDB) |
| `testing/ui-ux-testing/js/sync.js` | Sends the outbox to the Worker and takes back everyone's records; the "Sync now" line |
| `testing/ui-ux-testing/js/backup.js` | "Back up" downloads every record as one JSON file; "Restore" adds a backup's records back (nothing is deleted) |
| `testing/ui-ux-testing/js/rules.js` | Streaks, rest days, % done, habit strength: worked out, never stored |
| `testing/ui-ux-testing/js/sample.js` | Made-up data for "Preview with sample data" |
| `testing/ui-ux-testing/js/offline.js`, `sw.js` | Service worker: the page opens without internet (needs http://, not a file) |
| `testing/ui-ux-testing/smoke.js` | Smoke test: `node testing/ui-ux-testing/smoke.js` checks every page draws without crashing |
| `testing/ui-ux-testing/rules.test.js` | Rules tests: `node --test testing/ui-ux-testing/rules.test.js` |
| `testing/ui-ux-testing/state.test.js` | Tests for the checks every change must pass: `node --test testing/ui-ux-testing/state.test.js` |
| `testing/sync-worker/` | The Cloudflare Worker in Python: `src/entry.py` (`POST /sync`, app key, GitHub), `src/merge.py` (how changes fold into `data.json`). Run: `uv run pywrangler dev`, publish: `uv run pywrangler deploy` |
| `testing/sync-worker/tests/` | Merge tests: `python3 -m unittest discover testing/sync-worker/tests` |
| `testing/pipeline/` | The data pipeline in Python (steps 8–10): `pipeline.py` turns `data.json` into tables, checks them, and writes Parquet and a DuckDB database. Run: `uv run pipeline.py data.json out/`. Tests: `uv run python -m unittest test_pipeline`. `queries.sql` has SQL to try |
| `.github/workflows/pipeline.yml` | Runs the pipeline every night at 02:30 UTC and saves the results in the private data repository under `warehouse/` |
| `fonts/` | Figtree and Gabarito, stored so the app works offline (SIL Open Font Licence) |
| `DESIGN.md` | How it should look and behave |

## How I work
Everything is built first in `testing/ui-ux-testing/` as a real project, with
HTML, CSS and JavaScript in separate files. Once it all works there, it's
copied to the root as the real app with `./release.sh` (it runs the tests
first). The test copy keeps its own data on the device and never syncs to the
real Worker, so trying things there can't touch real data.

To open it with offline support, run `python3 -m http.server` in the project
folder and go to http://localhost:8000/ (the real app) or
http://localhost:8000/testing/ui-ux-testing/ (the test copy)

## Who builds what
Claude builds everything, including storage, sync and the data steps; I review
and read the code to learn from it. The sync server (step 7) and the data steps
(8–10) are in Python.

## Steps
1. ✓ Ticking habits, kept in memory (`js/state.js`, built by Claude)
2. ✓ Keep the data after a reload (went straight to IndexedDB, step 4)
3. ✓ Checks before every write (`check()` in `js/state.js`: ACID's C). Separate habits, topics and entries tables come in the Python pipeline (step 8)
4. ✓ IndexedDB (`js/db.js`: async code, transactions: ACID's A and D)
5. ✓ Back up and restore (`js/backup.js`: files, JSON)
6. ✓ Works offline (service worker), hosted on Cloudflare
7. ✓ Sync through a Cloudflare Worker in Python (free): the browser sends its
   outbox to the Worker, which commits `data.json` to the private repository
   (HTTP APIs, secrets, conflicts, optimistic locking). Built and tested
   locally; goes live once the Worker's secrets are set
8. ✓ SQL on my data with DuckDB (`testing/pipeline/`: tables habits (with `logs_time`), checkins, pauses, topics and reading (both with `habit_id`), notes, health, workouts; `queries.sql`)
9. ✓ Data quality checks in Python (`checks()` in `pipeline.py`: real dates, no future ticks, minutes 1–1440, known topics, unique ids)
10. ✓ Nightly pipeline with GitHub Actions, saving Parquet files into the private data repository (needs the `DATA_TOKEN` Actions secret)

## ACID
Where each property shows up in this project:

| Property | Where | How |
|---|---|---|
| Atomicity | IndexedDB, `js/db.js` | Save a record and its outbox entry in one transaction: both or neither |
| Consistency | `check()` in `js/state.js` | Every change is checked before it is saved: real `YYYY-MM-DD` dates, minutes 0–1440, allowed tick values, habit names 1–60 letters. A bad change is refused whole |
| Isolation | Worker → GitHub, `src/entry.py` | The API wants the file's current `sha`. If another device saved first, it refuses: the Worker fetches, merges, retries |
| Durability | Both | Saved when the IndexedDB transaction completes; synced when the GitHub commit succeeds |

Across devices the system is not ACID: each device works offline and merges
later (eventual consistency). The Worker applies each device's changes in
order, field by field, so two devices ticking different days both keep their
tick; when both change the same field, the one that syncs last wins. DuckDB in
step 8 is fully ACID.

## Status
The planner is live (2026-12-29): Today with the greeting panel, Health, Vision board, Settings and a first-visit welcome. Every page is checked in a real browser at 11 widths for overlaps (`testing/ui-ux-testing/browser-checks/overlap.js`).

Everything works end to end (2026-12-28):
- The app is live at https://habit-tracker.lc-habit-tracker.workers.dev and
  deploys on every push to `main`.
- It saves on the device, checks every change, and syncs through the Python
  Worker to `data.json` in the private `habit-data` repository.
- Back up and restore work from the buttons next to "Sync now".
- The nightly pipeline runs on GitHub Actions and writes Parquet, DuckDB and a
  quality report to `warehouse/` in `habit-data`.

Known gaps:
- The app key is typed into a plain prompt from "Sync now".
- Data model: the app still uses its screen-shaped records; the clean tables
  exist only in the pipeline.
