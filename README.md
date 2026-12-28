# Habit tracker

A small habit tracker for reading, meditating and learning, plus any habit I
add, that works offline. I'm
building it one step at a time to learn how data flows, how to store it, and as
much data engineering as a project this size allows. Learning matters more than
speed.

Plain HTML, CSS and JavaScript, no framework. Hosted on GitHub Pages.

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
6. **Sync:** sends the change to GitHub in the background.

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
- The permanent copy is `data.json` in a separate private repository. The
  GitHub token is typed into the app once per browser and never committed.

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
| `testing/ui-ux-testing/` | The design reference: `index.html`, `css/styles.css`, `js/app.js`. UI only: nothing is saved |
| `testing/ui-ux-testing/smoke.js` | Smoke test: `node testing/ui-ux-testing/smoke.js` checks all 4 pages draw without crashing |
| `fonts/` | The Figtree font, stored so the app works offline (SIL Open Font Licence) |
| `DESIGN.md` | How it should look and behave |

## How I work
Everything is built first in `testing/ui-ux-testing/` as a real project, with
HTML, CSS and JavaScript in separate files. Once it all works there, it's
copied to the root as the real app.

## Steps
1. One "Read" button that counts taps (memory)
2. Keep the count after a reload (localStorage, JSON)
3. Habits, topics and entries (data modelling, validation: ACID's C)
4. Move to IndexedDB (create, read, update, delete, async code, transactions:
   ACID's A, I and D)
5. Back up and restore (files, JSON)
6. Works offline (GitHub Pages, service worker)
7. Sync with the private data repository (APIs, tokens, conflicts, optimistic
   locking)
8. SQL on my data with DuckDB
9. Data quality checks in Python
10. Nightly pipeline with GitHub Actions, saving Parquet files

The timer, rest days and the Calendar, Insights and Milestones pages come
after step 4.

## ACID
Where each property shows up in this project:

| Property | Where | How |
|---|---|---|
| Atomicity | IndexedDB, step 4 | Save an entry and its outbox record in one transaction: both or neither |
| Consistency | Logic, step 3 | Check before every write: minutes 1–1440, `YYYY-MM-DD` dates, topic exists |
| Isolation | GitHub, step 7 | The API wants the file's current `sha`. If another device saved first, it refuses: fetch, merge, retry |
| Durability | Both | Saved when the IndexedDB transaction completes; synced when the GitHub commit succeeds |

Across devices the system is not ACID: each device works offline and merges
later, newest `updatedAt` wins (eventual consistency). DuckDB in step 8 is
fully ACID.

ACID is learned from scratch: none of it is implemented yet. Storage code goes
in its own files, such as `js/db.js` for IndexedDB and `js/sync.js` for GitHub,
separate from the screen code in `js/app.js`.

## Status
Planning is done. UI/UX testing is in progress in `testing/ui-ux-testing/`,
based on the "My habit week" artifact. Step 1 hasn't started.

Known gaps in the test page:
- Gabarito, the heading font, still loads from Google Fonts, so headings need
  the internet.
- It's UI only: no saving, sync, streaks, stats or sample data. Ticks and
  entries don't stick, and charts stay empty. That logic gets rebuilt from
  scratch in its own files (`js/db.js`, `js/sync.js`, `js/rules.js`).
