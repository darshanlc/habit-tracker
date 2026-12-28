// Made-up data for "Preview with sample data" on Insights, so the charts show something before real data exists.
// Nothing here is saved. The numbers are fixed (no Math.random), so the preview looks the same every time.

// Topic names used by the sample reading entries
const DEMO = { d1: "History", d2: "Science", d3: "Fiction" };

// A pseudo-random number from 0 to 1 that's always the same for the same inputs
const noise = (a, b) => (Math.abs(Math.sin(a * 12.99 + b * 78.2) * 43758.5) % 1);

// Every current habit with about a year of ticks. Habits get better over time, weekends are weaker,
// and later habits are a little less steady.
function sample() {
  return habits().map((h, i) => {
    const done = {}, at = {};
    for (let j = 363; j >= 0; j--) {
      const d = plus(today, -j), k = key(d), r = noise(j, i);
      const chance = 0.5 + ((363 - j) / 363) * 0.4 - (wd(d) > 4 ? 0.22 : 0) - i * 0.07;
      if (r < chance) {
        done[k] = true;
        at[k] = Math.round(([7.5, 6.8, 20][i % 3] + (r - 0.4) * 4) * 60); // usual hour, give or take
      }
    }
    return { ...h, order: i, days: null, done, at };
  });
}

// One or two made-up reading entries for day k, if the sample Read habit h is done that day.
function demoEntries(k, h) {
  if (h?.done[k] !== true) return [];
  const n = +k.slice(8) + +k.slice(5, 7) * 3;
  const t = from(k).getTime() + (n % 5 ? 20 : 8) * 36e5;
  const list = [{ at: t, t: "d" + ((n % 3) + 1), m: 15 + ((n * 7) % 30) }];
  if (n % 2) list.push({ at: t + 36e5, t: "d" + ((n % 2) + 1 + ((n % 3) % 2)), m: 10 + (n % 4) * 5 });
  return list;
}
