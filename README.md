# Habit tracker

A small habit tracker for reading, meditating and learning, plus any habit I
add, that works offline. I'm
building it one step at a time to learn how data flows, how to store it, and as
much data engineering as a project this size allows. Learning matters more than
speed.

The app is plain HTML, CSS and JavaScript, no framework, hosted on GitHub Pages.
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
3. **Storage:** saves one record in IndexedDB.
4. **Logic:** reads the records and adds them up.
5. **Screen:** redraws straight away.
6. **Sync:** sends the change to my Cloudflare Worker (Python), which commits
   it to `data.json` in the private repository.

## Data
- Stores: `habits`, `topics`, `entries`, `outbox` (changes not sent yet) and
  `settings` (this device only).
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
| `index.html` | The real app. Not created yet: it's copied from `testing/` once that works |
| `testing/` | All testing, one folder per kind |
| `testing/ui-ux-testing/` | The app being built: `index.html` and `css/styles.css` |
| `testing/ui-ux-testing/js/app.js` | Screens: drawing, dialogs, buttons |
| `testing/ui-ux-testing/js/dates.js` | Date helpers (`YYYY-MM-DD` day keys) |
| `testing/ui-ux-testing/js/state.js` | Data kept in memory. A reload clears it, until storage is built |
| `testing/ui-ux-testing/js/rules.js` | Streaks, rest days, % done, habit strength: worked out, never stored |
| `testing/ui-ux-testing/js/sample.js` | Made-up data for "Preview with sample data" |
| `testing/ui-ux-testing/js/offline.js`, `sw.js` | Service worker: the page opens without internet (needs http://, not a file) |
| `testing/ui-ux-testing/smoke.js` | Smoke test: `node testing/ui-ux-testing/smoke.js` checks every page draws without crashing |
| `testing/ui-ux-testing/rules.test.js` | Rules tests: `node --test testing/ui-ux-testing/rules.test.js` |
| `testing/sync-worker/` | The Cloudflare Worker in Python (`src/entry.py`). Only says hello for now; sync comes in step 7. Run: `uv run pywrangler dev`, publish: `uv run pywrangler deploy` |
| `fonts/` | Figtree and Gabarito, stored so the app works offline (SIL Open Font Licence) |
| `DESIGN.md` | How it should look and behave |

## How I work
Everything is built first in `testing/ui-ux-testing/` as a real project, with
HTML, CSS and JavaScript in separate files. Once it all works there, it's
copied to the root as the real app.

To open it with offline support, run `python3 -m http.server` in the project
folder and go to http://localhost:8000/testing/ui-ux-testing/

## Who builds what
Claude built the app up to where data engineering starts: screens, data in
memory, rules, sample data and offline. I build everything about data from
scratch, starting at step 2: storage, the data model, ACID, backup, sync and
the analytics steps. The sync server (step 7) and the data steps (8–10) are
in Python.

## Steps
1. ✓ Ticking habits, kept in memory (`js/state.js`, built by Claude)
2. Keep the count after a reload (localStorage, JSON)
3. Habits, topics and entries (data modelling, validation: ACID's C)
4. Move to IndexedDB (create, read, update, delete, async code, transactions:
   ACID's A, I and D)
5. Back up and restore (files, JSON)
6. ✓ Works offline (service worker, built by Claude; GitHub Pages hosting still to do)
7. Sync through a Cloudflare Worker in Python (free): the browser sends its
   outbox to the Worker, which commits `data.json` to the private repository
   (HTTP APIs, secrets, conflicts, optimistic locking)
8. SQL on my data with DuckDB
9. Data quality checks in Python
10. Nightly pipeline with GitHub Actions, saving Parquet files

## ACID
Where each property shows up in this project:

| Property | Where | How |
|---|---|---|
| Atomicity | IndexedDB, step 4 | Save an entry and its outbox record in one transaction: both or neither |
| Consistency | Logic, step 3 | Check before every write: minutes 1–1440, `YYYY-MM-DD` dates, topic exists |
| Isolation | Worker → GitHub, step 7 | The API wants the file's current `sha`. If another device saved first, it refuses: the Worker fetches, merges, retries |
| Durability | Both | Saved when the IndexedDB transaction completes; synced when the GitHub commit succeeds |

Across devices the system is not ACID: each device works offline and merges
later, newest `updatedAt` wins (eventual consistency). DuckDB in step 8 is
fully ACID.

ACID is learned from scratch: none of it is implemented yet. Storage code goes
in its own files, such as `js/db.js` for IndexedDB and `js/sync.js` for sending
to the Worker, separate from the screen code in `js/app.js`. The Worker gets
its own folder.

## Status
The app works in memory in `testing/ui-ux-testing/`: ticking, rest days,
reading log, topics, notes, streaks, Insights and Milestones. A "hello" Cloudflare
Worker in Python is deployed (`testing/sync-worker/`). Next is step 2, mine:
keep the data after a reload.

Known gaps in the test page:
- Nothing is saved: a reload clears all data. Saving comes in steps 2 and 4
  (`js/db.js`), sync in step 7 (`js/sync.js` and the Python Worker).
