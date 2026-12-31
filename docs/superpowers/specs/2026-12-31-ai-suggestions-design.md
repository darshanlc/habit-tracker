# AI suggestions on Today — short design

## Why
The user wants Today to show suggestions from Claude based on their own trackers, so the app nudges them
at the right moments of the day. It refreshes 3 times a day.

## Goals
- 2–3 short, specific suggestions on Today, based on where the user stands right now.
- New ones each **morning** (before 12:00), **afternoon** (12:00–17:00) and **evening** (from 17:00).
- At most 3 Claude calls a day per device, and none on days the app isn't opened.

## Non-goals
- No chat, no free-form questions to Claude.
- No scheduled or background runs, and suggestions are not synced between devices.
- Journal text, vision board, name and location are not sent.

## Anti-goals (a failure even if it works)
- The Claude key reaches the browser or the repo.
- Guilt-tripping or nagging tone, or generic advice that ignores the data.
- Today gets slower or breaks when offline or when Claude fails.

## Approaches
- **A. Ask Claude when the app opens, through the sync worker (picked).** Key stays a worker secret,
  uses the latest local data, costs nothing on days the app isn't opened. First open in each part of the day waits ~1–2 s.
- B. Scheduled worker runs 3× a day: instant, but runs and costs daily, reads yesterday's synced data, more parts.
- C. Browser calls Claude with a key pasted into Settings: no worker change, but the key sits on every device.

## Design
- **Worker** (`testing/sync-worker/src/`): new `POST /suggest` route beside `/sync`, same allowed origins and
  `X-App-Key` check. New secret `ANTHROPIC_API_KEY` (the user sets it with `npx wrangler secret put`, never in chat or files).
  Body: `{part, summary}`, at most 4 KB, checked before calling Claude. Calls the Claude Messages API with the
  smallest current model (Haiku), a short system prompt (kind, specific, 3 suggestions max, each under ~20 words),
  and returns `{tips: [..]}`. Errors return a plain JSON error; the page then shows nothing.
  Prompt building and answer checking live in a small pure module with a unit test, like `merge.py`.
- **Page** (`testing/ui-ux-testing/js/`): builds the summary on the device: part of day; each active habit with
  done today / not, streak and last-7-days count; today's water, sleep and steps against the goals; workouts this
  week against the weekly goal. Saved in localStorage `habit-tracker-ai` as `{day, part, tips}`; asks only when the
  saved one is for another day or part. The test copy never calls (WORKER_URL is empty there).
- **Today UI**: a frosted card under the hero, "For this morning" / "afternoon" / "evening", with the suggestions as
  short lines. Hidden while loading the first time, offline, or on error.
- **Settings**: an "AI suggestions" switch (on by default) with one line saying what is sent to Claude.
- **Docs**: README (feature, data sent, new secret) and DESIGN.md (card).

## Left to the builder
Exact prompt wording, card styling within the olive-teal theme, request timeout (~10 s), and the worker URL
derived from the sync URL (`/sync` → `/suggest`).
