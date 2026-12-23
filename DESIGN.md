# Design

The look and behaviour of the habit tracker. The working example is the test
version of the app (`prototype.html` once renamed). Follow its look, but build
it one step at a time. Leave out its "Test tools" column.

## Feel
Calm, plain and quick. White space, thin borders and one green accent. No
gradients or decoration. Only the reading panel has a shadow, because it floats.

## Colours
Follow the device's light or dark mode.

| Use | Light | Dark |
|---|---|---|
| Background | `#ffffff` | `#0f1612` |
| Text | `#15211a` | `#eaf3ed` |
| Quiet text | `#55645b` | `#a3b5aa` |
| Borders | `#d5ded8` | `#2f3d35` |
| Green: main buttons, selected view, done days | `#1b7a43` | `#63cf8f` |
| Text on green | `#ffffff` | `#0b2415` |
| Delete and errors | `#b3261e` | `#ffb4a8` |

## Text
- Font: Figtree, with the system font as a fallback. Store the font file in the
  project so it works offline.
- Sizes: page title 30–38px, section title 21px, card title 22px bold, body
  16px, small text 14px.
- Weights: 400, 600 and 700.
- Short, plain labels: "Log reading", "Add", "Start", "Stop".
- Times read like "50 min" or "1 h 5 min".

## Sizes
- App width: up to 760px, centred.
- Buttons and inputs: at least 44px high, 10px corners.
- Cards: 1px border, 16px corners, 18px padding, 14px apart.

## Layout, top to bottom
1. "Habit tracker" on the left, sync status in small quiet text on the right.
2. Day, Week and Month buttons on the left, Settings on the right. The selected
   one is green.
3. The date, such as "Today, Dec 23", with back and forward arrows.
4. Read card.
5. Meditate card.

### Read card
- "Read" on the left, a green "Log reading" button on the right.
- Once logged, the title becomes "✓ Read, 45 min".
- Below it, one row per topic: name on the left, total on the right.
- Clicking a topic opens its entries, each with minutes, note, Edit and Delete.

### Meditate card
- "Meditate" on the left. A minutes box (10 by default) and a green Start on the
  right.
- While running, it shows the time left and a Stop button.
- Below it, a text link: "Forgot the timer? Type the minutes".

### Reading panel
- 320px wide, 16px corners, soft shadow. Floats over the page.
- Dragged by its title bar, and it opens where it was left.
- Fields: Topic, Minutes, "What did you learn?", then a full-width green Add.
- Errors appear in red under the field, in plain words.
- On screens up to 700px wide it sits at the bottom, full width, not draggable.

### Week and Month
- A grid from Monday to Sunday. Today has a thicker border.
- Each day has two small marks: R for Read, M for Meditate. Done is green with
  a tick. Not done is a dashed outline.
- Clicking a day opens it. Future days are faded and can't be clicked.

### Settings
- Topics: rename in place, Remove, and a box to add one.
- Backup: copy as text, or paste a backup to restore it.
- GitHub token: not in the test version yet.

## How it behaves
- The screen updates at once. Syncing happens in the background.
- Add closes the panel and shows "Added 30 min of History" with Undo for 8
  seconds. The message is at the bottom on a laptop and at the top on a phone,
  so it never covers the Add button.
- Delete is replaced by "Are you sure? Delete / Keep" in the same place, with no
  pop-up.
- A double click on Add never saves twice.

## Accessibility
- Never show something with colour alone. Always add a tick or a word.
- Everything works with the keyboard, with a clear green outline on focus.
- Turn off animation if the device asks for less motion.
- Nothing scrolls sideways on a 360px-wide phone.
