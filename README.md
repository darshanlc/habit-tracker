# Habit tracker

A small habit tracker for reading and meditating that works offline. I'm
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
- Read and Meditate both use `entries`. Totals, ticks and streaks are worked
  out from them, never stored, so they can't disagree.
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
| `index.html` | The app, built step by step |
| `prototype.html` | A test version of the whole design, for reference only |
| `testing/` | All testing, one folder per kind, such as `testing/ui-ux-testing/` |
| `fonts/` | The Figtree font, stored so the app works offline (SIL Open Font Licence) |
| `DESIGN.md` | How it should look and behave |

## Steps
1. One "Read" button that counts taps (memory)
2. Keep the count after a reload (localStorage, JSON)
3. Habits, topics and entries (data modelling)
4. Move to IndexedDB (create, read, update, delete, async code)
5. Back up and restore (files, JSON)
6. Works offline (GitHub Pages, service worker)
7. Sync with the private data repository (APIs, tokens, conflicts)
8. SQL on my data with DuckDB
9. Data quality checks in Python
10. Nightly pipeline with GitHub Actions, saving Parquet files

The timer, Week and Month views and the draggable panel come after step 4.

## Status
Planning is done. UI/UX testing is in progress in `testing/ui-ux-testing/`.
Step 1 hasn't started.
