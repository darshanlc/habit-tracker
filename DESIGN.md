# Design

The look and behaviour of the habit tracker. The app files in the root
(`index.html`, `css/`, `js/`) are the real thing; follow this document when
changing them.

## Feel
A calm yearly planner in olive and teal. Soft green glows behind frosted-glass cards, bold round
headings, round shapes and big tap targets. Today opens on a real looping
nature video, a different place for each day of the week.
Ticking a habit fills its card with colour. Motion is short and soft, and all of
it stops if the device asks for less motion.

## Colours
One theme everywhere: **olive to teal** (chosen 2026-12-29). Every colour in
the app, from the sky and hills on Today to the charts and the vision board
notes, is a shade between olive green and teal. The only exception is red, kept
for "Remove" and "Delete" so a warning still looks like one. Follow the
device's light or dark mode.

| Use | Light | Dark |
|---|---|---|
| Page background (under soft glows: pale olive, mint, sage, aqua) | `#f2f5ee` | `#0f1c19` |
| Text, main buttons, selected options | `#1d3530` | `#e8f1eb` |
| Cards and inputs (frosted glass) | `#ffffff94` | `#ffffff10` |
| Dialogs, selected page in the sidebar | `#ffffff` | `#1b2c28` |
| Soft fill, empty days | `#e2eadf` | `#263a35` |
| The empty part of rings, the sleep dial, water bars and the trail; days to come | `#d9e3d6` | `#ffffff2e` |
| Quiet text | `#4d6560` | `#a8beb6` |
| Lines | `#86a097` | `#6d8a81` |
| Hairlines | `#dce5d8` | `#263a35` |
| Main accent (charts, calendar) | `#0f766e` | `#5fd0c0` |
| Selected: switches, chips, current page, today, full days | `#0b6b5c`, white text | `#5fd0c0`, dark text |
| Main button (Save, Log workout) | gradient `#5c6a12` to `#0b6b5c` to `#007a85` | same |
| Health: sleep, water, steps | `#8a9a1e` (olive), `#1f9fb4` (blue-teal), `#53a062` (green) | same |
| The sun on Today | butter gold `#e6d873` | same |
| Vision board | sage felt `#b7c8a2` in a pine frame `#3f5a45` | `#3b4d38`, `#2c4234` |
| Delete (the one red) | `#b3261e` | `#ffb4a8` |

Each habit has its own colour, picked from 7 swatches: Olive, Moss, Green,
Jade, Teal, Sea and Pine. Vision board notes come in Sage, Mint, Pistachio,
Aqua, Leaf, Cream, Stone and Pine. Any new colour must come from this range.

## Text
- Headings: Gabarito, a round modern sans. Body text: Figtree. Both are stored
  in `fonts/` so they work offline. The system font is the fallback for both.
- Sizes: page title 34–52px, section title 26px, card title 20–25px, body
  16px, small text 13–15px.
- Short, plain labels, such as "A line about today", "How long did you read?",
  "What did you learn?".

## Shared parts
- Pick-one switches (All / To do / Done, time range, sleep / water / steps) sit in
  one soft track, with the choice filled in the accent. Longer lists that wrap
  (habits, workout types) are separate chips with the same fill.
- Plain buttons on cards and in dialogs have a soft fill, so they show on white.
- Big numbers sit in tiles. Bars have round ends. Empty heat map squares are a
  soft fill, with no outline.
- The month calendar speaks the same language as the week strip: the date sits in
  a disc that fills from the bottom, solid when everything was done.

## Sizes
- App width: up to 1140px, centred.
- Buttons and inputs: at least 44px high and fully rounded (22px corners).
  Small ones (year arrows, scenes, Edit, Undo, drag handles, card menus) are at least 40px each way;
  a card's ⋯ looks smaller but the whole 40px can be tapped.
- Cards: frosted glass with a thin white edge, 28px corners. The bottom bar has 30px corners.

## Pages
7 pages: **Today**, **Health**, **Vision board**, **Calendar**, **Insights**,
**Milestones** and **Settings**, each with its own address
(`#today` and so on). It is laid out like an app: on a screen 900px or wider a
frosted sidebar on the left, topped by the year and the word of the year; on a
phone a bar at the bottom with short labels.

### First visit
A welcome dialog asks "What should it call you?" (and, optionally, the word for
the year). The name is used in the greeting, the all-done message and the tab
title ("Name's planner"). "Skip for now" or Escape closes it for good; the name
can be set later in Settings. On a new device it waits for the first sync, so a
name that is already saved is not asked for again.

### Today
- The greeting panel is a rounded card over a real looping video. Left: the date, a big
  two-line greeting ("Good morning," then the name), "Your word for 2027 is …"
  with Edit, and two frosted tiles: day streak, and level with a progress bar.
  Right: the year with ‹ › and the scene picker (icons). "Edit" opens Your
  planner: name, the word for the year shown, and daily goals.
- The orb is today's progress: a frosted-glass circle showing "2/3 done
  today", with a gold ring that fills as habits are ticked. The video starts
  dim and muted and comes to full light and colour when everything is done;
  then the orb glows gold. At night it is a moon. On a phone the count moves to the habits
  panel and the sun is only decoration.
- AI suggestions: a frosted card under the greeting panel, "For this morning"
  (afternoon from 12:00, evening from 17:00), with 2–3 one-line tips, each with
  a small teal dot. Hidden until tips arrive, when offline, on any error, or when
  turned off in Settings. New tips once per part of the day.
- The day streak counts days with at least one habit ticked.
- The year switch changes the word of the year, the vision board and the yearly
  heat map in Insights, so the same planner works for 2027, 2028 and on. The
  year shown is saved and synced, so every device opens on the same year.
- Points: 10 per habit ticked, 20 per workout, 10 for the water goal, 10 for the
  steps goal, 5 for logging sleep. Every 1,000 points is a level. Worked out
  from the data, never stored.
- The scene is a real video (from Mixkit, free licence), 12 seconds, looping
  without a visible jump, no sound, about 1–3 MB each, in `media/`:
  Monday waves washing over a beach from above, Tuesday a forest with
  sunbeams, Wednesday a turquoise waterfall, Thursday a green meadow with a big
  tree, Friday a turquoise lake among forested hills, Saturday swaying leaves
  against the sky, Sunday golden sunset waves. A still photo of the same place
  shows instead when the device asks for less motion or to save data, while
  the video loads, and offline (videos are not kept for offline use).
  A play/pause button next to the scene picker overrides that, and the choice
  is kept on the device. If the browser blocks the video from starting on its
  own, the first click or key press starts it.
- Dawn, day, evening and night tint the video (warm at dawn, golden in the
  evening, dark teal at night). A dark wash on the left and at the bottom keeps
  the white text readable on every video.
- Weather: only if this browser already allows location for the site (the app
  never asks), a tile shows the temperature and conditions, and the scene shows
  them: rain or drizzle streaks tilted by the wind, falling snow, drifting fog,
  lightning flashes in a storm; cloudy, rainy and foggy days dim the video. Auto
  then follows the real sunrise and sunset. Updated every 30 minutes. Settings
  has °C / °F.
- The week: one frosted strip with a disc per day. The disc shows the date and
  fills from the bottom with the share of habits done; a complete day turns gold
  with a check, and complete days in a row are joined by one bar. A day of only
  rest has a gold outline and keeps the bar going. Today has a white ring; days
  to come are just a number. Under each disc, one pip per planned habit in its
  colour (outlined for rest, faint if not done). Missed days stay plain, with no
  cross or red. Each day has a spoken label ("2 of 3 done, 1 resting").
- "Today's habits" is a frosted panel: All / To do / Done, + to add, and
  compact cards washed in the habit's colour, filled solid when ticked.
- One card per habit: near-white with a hint of its colour, a ring icon,
  name, seven small bars for the last 7 days, and a timer
  button if the habit has one. Tapping the card ticks it, and the colour fills
  the card. "⋯" opens its settings.
- A habit that logs time shows its choices and minutes for the day.
- "+" adds a habit. "A line about today" is an optional daily note. It saves
  as you type and syncs like everything else.
- Cards sit three to a row on a wide screen, two on a tablet, one on a phone.
  A single card keeps its size; it does not stretch across the row.
- The habit cards are the panel of habits I'm tracking now. Below it, "Not
  tracking" holds habits set aside, as coloured chips. Drag a card's ⠿ grip down
  into it, or tap the grip, to set a habit aside; drag a chip back up, or tap
  it, to track it again. Undo is offered. Set-aside days count as not planned,
  so they never break a streak, and the history stays.
  While dragging, a copy of the card stays under the finger at the point it was
  grabbed. It is moved with `transform` only and has no blur, so it stays smooth.

### Health
For today: **Water** (a glass with tinted sides, two moving waves and rising
bubbles; each tap drops water in and the level rises; Undo), **Sleep** (drag along
the curve, 0–12 hours; the knob stays under the finger, and only the curve holds the
page still, so swiping beside it scrolls), **Steps** (+1,000 and Reset, a little man
on a trail to the flag, below), **Workouts** (pick a type and a length, Log workout; this week's list,
tap one to remove it, with Undo) and **This week** (sleep and water bars,
Monday to Sunday; days to come stay empty). On a phone the workout choices sit under the
ring. Goals come from Your planner.

The man in Steps wears a teal top and olive trousers. He stands where today's steps are and
faces the flag. He is always busy, picking a new move at random every few seconds: standing,
strolling, jogging, jumping, a backflip, two ways of sitting, waving, looking out for the flag,
stretching, squats and dancing. When the steps change he walks there, or runs if it is
far; after Reset he turns round and goes back. He stops while he is off screen. If the
device asks for less motion he only changes pose every 5 seconds, unless the Today video was
turned on with its play button.

### Vision
A sage felt pinboard in a dark pine frame, one per year shown. Pictures are instant
prints on white paper, held by a strip of tape, with the caption handwritten
underneath; the whole picture shows, never cropped. Words are paper notes in a
soft green or teal colour, held by a pin. Each card sits at a slight tilt (always the same
for that card) and straightens under a mouse. Cards pack together like a collage,
each as tall as it needs; small, medium and large are 1, 2 or 3 columns wide
(two columns on a phone). "+ Words" and "+ Picture" add cards; ⋯ changes the
words, size (small, medium, large), colour or picture, moves it (Earlier, Later), or removes it (Undo).
An empty board shows six ideas (a place to visit, a skill to learn…); tapping
one starts a card. Drag a card onto another to move it; on a phone use Earlier and Later; with the
keyboard, focus ⋯ and use the arrow keys. Pictures are shrunk on the device before saving. A new card drops
onto the board; nothing else moves.

### Settings
Your planner (name, word of the year, goals) and Sync and backup (Sync now,
Back up, Restore).

### Calendar
- One week of all habits, Monday to Sunday, with back and forward arrows.
  Done days are filled circles, and days done in a row are joined.
- "Mark rest days": each habit gets 2 rest days a week, which keep a streak
  going. Rest days are dashed circles.
- A month card: each day has a ring that fills as more habits are done.
- "Notes from this week" and "What you learned".

### Insights
- Two tabs at the top: **Habits** and **Health**. Both use the same time range
  (4 weeks, 12 weeks or 1 year; opens on 1 year), and one row of buttons picks
  the habit or the health measure.
- Charts are different kinds on purpose, one job each, and each has its numbers
  written next to it, so none needs a hover to be read:
  - split bar: one whole and its parts (done, rest, missed)
  - two bars: this against that (weekdays and weekends)
  - day strip: 24 hours, stronger colour where more happens
  - dots against a band: each night against 7 to 9 hours
  - bars against a line: each day or week against a goal
  - glasses: an average day of water
- "What stands out" sits above the charts: up to 5 short sentences, each with
  the number behind it. A sentence is left out when there is too little data.
- "See the numbers as a table" gives the weekly numbers on both tabs.

**Habits tab**
- "Preview with sample data" fills the charts before you have 2 weeks of data.
- It covers only the habits being tracked now: the habit buttons, the
  totals, every chart and the table. A habit moved to "Not tracking" leaves the
  page and comes back with its full history when tracked again.
- All habits: completion by week, by weekday, habit by habit, time of day,
  Read's logged time, habit strength, a year grid, and "Every habit, day by
  day": a calendar heat map for each habit (weekdays down, weeks across, months
  on top) for the whole year, in the habit's colour (striped for rest days,
  faint for days it isn't planned). Squares are 9 to 13px, one habit per row, so
  a laptop shows the full year without scrolling.
- One habit: the same cards for every habit, with no wording that fits only
  some. What stands out (lately, after a miss, across the week, the streak),
  completion by week, where your days went, last 4 weeks, week by day, getting
  back after a miss, longest streaks, when you tick, strength and the year.
- "Getting back after a miss" is there because research on habits finds that
  one missed day matters little and many missed days do. A miss is never red.
- A habit that logs time adds: time logged, how long at a time, and where it
  went over time (its choices).

**Health tab**
- Sleep, Water, Steps and Workouts each have their own title, four numbers,
  sentences and four cards:

| Measure | Cards | Compared with |
|---|---|---|
| Sleep | last 30 nights, how long nights are, habits the day after, weeknights and weekends | your goal, and the 7 to 9 hours advised for adults |
| Water | an average day in glasses, how close you get, week by day, workout days | your goal (needs differ, and it says so) |
| Steps | last 30 days, how active days are, week by day, weekdays and weekends | your goal, and 7,000 steps |
| Workouts | minutes each week, what you do, which days, weeks at the goal | your goal, and the WHO's 150 minutes a week |

- Below them: the weekly average as a share of the goal (not for workouts) and a
  year heat map, stronger the closer the day came to the goal, in the measure's
  colour. Last, all of your health at a glance, with journal days.
- A 0 counts as not logged. Water and steps leave today out until the goal is
  reached, because the day isn't over.
- Links between two things (sleep and habits) say that they may go together
  without one causing the other.

### Milestones
- Badges at 7, 30, 66, 100 and 365 days in a row. Each is a ring that fills with
  progress around its number; an earned one is a solid disc in the habit's colour.

## Dialogs
Dialogs float in the middle on a laptop. On screens up to 600px wide they slide
up from the bottom as a sheet.

### Habit settings
- Quick ideas (Exercise, Drink water, Sleep on time, Journal), then Name and
  "When will you do it?".
- "Days, timer, dropdown and look": planned days, a timer from 1 minute to 1
  hour, "Log time with a dropdown" with its comma-separated choices, an icon
  and a colour. Everything can be edited later.
- "Move earlier" and "Remove". No habit is permanent: any one can be removed.
- A name in use shows "… is already taken" in a tinted box under the name. If it
  belongs to a removed habit, the box offers "Bring it back" (as it was, with its
  history; days away count as not planned) and "Start fresh" (an empty habit).

### Time log (any habit with a dropdown)
- The week at the top, so any day can be picked. Days with entries have a dot.
- Minutes with − and + buttons, and quick choices underneath.
- "Which one?" list with "Edit choices", where choices can be renamed, removed or added.
  Old entries are kept.
- "What did you learn?" is optional.
- The day's entries are listed below. Tapping one edits it.

## How it behaves
- The screen updates at once.
- The page opens without internet: a service worker keeps a copy of its files.
- Changes show a message with Undo for 7 seconds, just above the bottom bar.
- A ticked Read day with no time logged says so, and offers "Remove tick".
- Charts show the exact value when you hover over or tap them.

## Saving and sync
- GitHub is the database: the permanent copy is `data.json` in a separate
  private repository. The device keeps its own copy, so the app works offline.
- Changes save on the device at once, then sync to GitHub in the background.
- A small, quiet sync status, such as "Saved" or "Offline, 3 changes waiting",
  so it's always clear whether GitHub has the latest data.
- A "Sync now" button next to the status, to push and pull straight away.
- The app key (sent to the Cloudflare Worker) is asked for the first time
  "Sync now" is tapped, then kept in this browser. Never committed. The GitHub token stays in
  Cloudflare and never reaches the browser.
- "Back up" and "Restore" sit next to "Sync now". Back up downloads one JSON
  file; Restore asks before adding a file's records, and never deletes any.
- A change that fails a check (a wrong date, too many minutes) is not saved,
  and the status line says why.

## Layout checks
No element may overlap another, at any width. A browser check loads every page
at 11 widths (320px to 1920px), with a short and a long name, and reports
sideways scrolling, overlapping parts of the greeting panel (date, greeting,
word, stat tiles, controls, sun, the week's trees) and cut-off text. The
greeting panel grows with its text instead of having a fixed height, and its
text column stops before the sun.

## Accessibility
- Never show something with colour alone. Done days have a tick, rest days a
  dash, and every chart has a table.
- Everything works with the keyboard, with a clear 3px outline on focus.
- Turn off animation if the device asks for less motion.
- Nothing scrolls sideways on a 360px-wide phone.
