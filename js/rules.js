// Rules: everything worked out from the data, never stored.
// Pure functions: data in, answer out. No screen, no storage.
// A habit h looks like { id, order, days, done: { "2026-12-28": true | "rest" | false } }.
// k is a day key ("2026-12-28"), d is the same day as a Date (optional, saves work).

// The day a custom habit was added, as a day key. Default habits return "" (they always existed).
// Custom habits use the time they were added as their order, which is a huge number.
const born = (h) => (h.order > 1e12 ? key(new Date(h.order)) : "");

// True when habit h was set aside ("Not tracking") on day k.
// pauses: { firstDay: dayItCameBack }, or "" as the end while it is still set aside.
const pausedOn = (h, k) => Object.entries(h.pauses || {}).some(([a, b]) => k >= a && (b === "" || k < b));

// The state of habit h on day k:
//   true = done, "rest" = rest day, "off" = not planned that day (not one of its weekdays, or set aside),
//   undefined = open or missed.
function val(h, k, d) {
  if (h.done[k]) return h.done[k];
  if (pausedOn(h, k)) return "off";
  if (h.days && !h.days.includes(wd(d || from(k)))) return "off";
  return undefined;
}

// The first day h was done or rested, or undefined if never.
const first = (h) => {
  let m;
  for (const k in h.done) if (h.done[k] && (m === undefined || k < m)) m = k;
  return m;
};

// How many rest days h has used in the week of date d.
const resting = (h, d) => [...Array(7)].filter((_, i) => h.done[key(plus(monday(d), i))] === "rest").length;

// Walks every day from start to today and counts:
//   cur   = current streak: done days in a row. A rest or "off" day keeps it, a missed day resets it.
//           Today doesn't reset it yet, because the day isn't over.
//   best  = the longest streak
//   sum   = all done days
//   score = habit strength 0-100: grows with every done day, dips a little after a miss,
//           so one bad day never wipes it out. It's an average where recent days count most.
// get(k, d) gives the day's state, like val. each(k, score), if given, is called for every day (for charts).
function run(get, start, each) {
  let cur = 0, best = 0, sum = 0, score = 0;
  const tk = key(today);
  if (start) {
    for (let d = from(start); d <= today; d = plus(d, 1)) {
      const k = key(d), v = get(k, d);
      if (v === true) {
        cur++;
        sum++;
        score = score * 0.948 + 0.052;
      } else if (!v && k !== tk) {
        cur = 0;
        score *= 0.948;
      }
      best = Math.max(best, cur);
      each?.(k, score);
    }
  }
  return { cur, best, sum, score: Math.round(score * 100) };
}

// Streaks and strength for one habit
const stats = (h, each) => run((k, d) => val(h, k, d), first(h), each);

// A combined "habit" for a list: done on a day only if every habit that existed then is done or resting.
// Returns a get(k, d) function for run.
const together = (list) => (k, d) => {
  const on = list.filter((h) => k >= born(h));
  if (!on.length || !on.every((h) => val(h, k, d))) return undefined;
  return on.some((h) => h.done[k] === true) || "rest";
};

// The first day any habit in the list was done
const start = (list) => list.map(first).filter(Boolean).sort()[0];

// Share of planned days done between dates a and b, for the habits in list.
// Rest days, "off" days and today (if still open) don't count. test(d), if given, picks which days count.
function rate(list, a, b, test) {
  let hit = 0, of = 0;
  const tk = key(today);
  for (const h of list) {
    const f = first(h);
    if (!f) continue;
    for (let d = a; d <= b; d = plus(d, 1)) {
      const k = key(d);
      if (k < f || k > tk || (test && !test(d))) continue;
      const v = val(h, k, d);
      if (v === "rest" || v === "off" || (!v && k === tk)) continue;
      of++;
      if (v === true) hit++;
    }
  }
  return { hit, of, pct: of ? Math.round((hit / of) * 100) : null };
}

// Misses of habit h since date a. back: for each time it was picked up again, how many planned days in a row
// had been missed (1 = back at the very next chance). open: planned days missed in a row up to now.
// Rest days, "off" days and an open today don't count.
function misses(h, a) {
  const back = [], f = first(h), tk = key(today), ak = key(a);
  let n = 0, began = "";
  if (f) {
    for (let d = from(f); d <= today; d = plus(d, 1)) {
      const k = key(d), v = val(h, k, d);
      if (v === true) {
        if (n && began >= ak) back.push(n);
        n = 0;
      } else if (!v && k !== tk) {
        if (!n) began = k;
        n++;
      }
    }
  }
  return { back, open: n };
}

// The numbers behind one health measure. L: its logged days [{ k, d, v }], oldest first.
//   avg = average, met = days at the goal, swing = usual change from one day to the very next (null if none),
//   days = average for each weekday (Monday first), week and end = average on Mon-Fri and on Sat-Sun (null if none).
function healthSum(L, goal) {
  const mean = (a) => (a.length ? a.reduce((n, v) => n + v, 0) / a.length : null);
  const of = (test) => mean(L.filter((x) => test(wd(x.d))).map((x) => x.v));
  const jumps = L.flatMap((x, i) => (i && key(plus(L[i - 1].d, 1)) === x.k ? [Math.abs(x.v - L[i - 1].v)] : []));
  return {
    n: L.length,
    avg: mean(L.map((x) => x.v)),
    met: L.filter((x) => x.v >= goal).length,
    swing: mean(jumps),
    days: [...Array(7)].map((_, i) => of((w) => w === i)),
    week: of((w) => w < 5),
    end: of((w) => w > 4),
  };
}

// Points and level, worked out from saved data (never stored): 10 per habit ticked, 20 per workout,
// 10 for reaching the water goal, 10 for the steps goal and 5 for logging sleep. Every 1,000 points is a level.
function points(list, days, goals) {
  let p = 10 * list.reduce((n, h) => n + Object.values(h.done).filter((v) => v === true).length, 0);
  for (const [, d] of days) p += 20 * d.wo.length + (d.water >= goals.water ? 10 : 0) + (d.steps >= goals.steps ? 10 : 0) + (d.sleep > 0 ? 5 : 0);
  return { points: p, level: Math.floor(p / 1000) + 1, into: p % 1000 };
}

// Days in a row with at least one habit ticked. Today doesn't break it while it's still open.
const dayStreak = (list) => run((k) => list.some((h) => h.done[k] === true) || undefined, start(list)).cur;
