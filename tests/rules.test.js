// Tests for js/rules.js: known inputs, known answers.
// Run: node --test tests/rules.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Load dates.js and rules.js together, as the browser does, and fix "today" to 2026-12-28 (a Monday).
const ctx = vm.createContext({});
for (const f of ["js/dates.js", "js/rules.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), ctx);
vm.runInContext('today = from("2026-12-28")', ctx);
const { stats, rate, resting, val, from, misses, healthSum } = vm.runInContext("({ stats, rate, resting, val, from, misses, healthSum })", ctx);

// A habit with the given done days
const habit = (done, days = null) => ({ id: "h", order: 0, days, done });

test("3 done days in a row ending yesterday = streak 3", () => {
  const s = stats(habit({ "2026-12-25": true, "2026-12-26": true, "2026-12-27": true }));
  assert.equal(s.cur, 3);
  assert.equal(s.best, 3);
  assert.equal(s.sum, 3);
});

test("today not done yet keeps the streak", () => {
  assert.equal(stats(habit({ "2026-12-26": true, "2026-12-27": true })).cur, 2);
});

test("a missed day resets the streak, best remembers", () => {
  const s = stats(habit({ "2026-12-22": true, "2026-12-23": true, "2026-12-24": true, "2026-12-26": true, "2026-12-27": true }));
  assert.equal(s.cur, 2); // 25th missed
  assert.equal(s.best, 3);
});

test("a rest day keeps the streak but doesn't add to it", () => {
  const s = stats(habit({ "2026-12-25": true, "2026-12-26": "rest", "2026-12-27": true }));
  assert.equal(s.cur, 2);
  assert.equal(s.sum, 2);
});

test("a day that isn't planned is 'off' and keeps the streak", () => {
  // Planned Mon-Fri only (0-4). Dec 26 and 27 are Sat and Sun.
  const h = habit({ "2026-12-24": true, "2026-12-25": true, "2026-12-28": true }, [0, 1, 2, 3, 4]);
  assert.equal(val(h, "2026-12-26"), "off");
  assert.equal(stats(h).cur, 3);
});

test("rest days used are counted per week", () => {
  // Week of Mon Dec 21: two rest days
  assert.equal(resting(habit({ "2026-12-22": "rest", "2026-12-24": "rest", "2026-12-29": "rest" }), from("2026-12-23")), 2);
});

test("rate leaves out rest days and an open today", () => {
  // Dec 24 done, 25 missed, 26 rest, 27 done, 28 (today) open: 2 done of 3 counted days
  const r = rate([habit({ "2026-12-24": true, "2026-12-26": "rest", "2026-12-27": true })], from("2026-12-24"), from("2026-12-28"));
  assert.deepEqual({ ...r }, { hit: 2, of: 3, pct: 67 });
});

test("a habit never done has no streak and no rate", () => {
  assert.deepEqual({ ...stats(habit({})) }, { cur: 0, best: 0, sum: 0, score: 0 });
  assert.equal(rate([habit({})], from("2026-12-01"), from("2026-12-28")).pct, null);
});

test("strength grows with done days and stays between 0 and 100", () => {
  const done = {};
  for (let i = 1; i <= 60; i++) done["2026-" + (i <= 31 ? "10-" + String(i).padStart(2, "0") : "11-" + String(i - 31).padStart(2, "0"))] = true;
  const s = stats(habit(done));
  assert.ok(s.score > 0 && s.score <= 100, "score " + s.score);
});

test("days set aside (Not tracking) are not missed: the streak survives", () => {
  const h = { ...habit({ "2026-12-22": true, "2026-12-23": true, "2026-12-27": true }), pauses: { "2026-12-24": "2026-12-27" } };
  assert.equal(val(h, "2026-12-25"), "off");
  assert.equal(val(h, "2026-12-27"), true);
  assert.equal(stats(h).cur, 3);
});

test("a habit still set aside is off from that day on", () => {
  const h = { ...habit({}), pauses: { "2026-12-20": "" } };
  assert.equal(val(h, "2026-12-19"), undefined);
  assert.equal(val(h, "2026-12-28"), "off");
});

test("points: 10 a tick, 20 a workout, goals add a bonus; 1,000 points a level", () => {
  const { points, dayStreak } = vm.runInContext("({ points, dayStreak })", ctx);
  const goals = { water: 8, sleep: 8, steps: 8000, workouts: 3 };
  const h = { done: { "2026-12-26": true, "2026-12-27": "rest", "2026-12-28": true }, days: [1, 1, 1, 1, 1, 1, 1] };
  const day = { water: 8, sleep: 7, steps: 100, wo: [{ t: "Walk", m: 30 }] };
  const r = points([h], [["2026-12-28", day]], goals);
  assert.equal(r.points, 20 + 20 + 10 + 0 + 5); // 2 ticks, 1 workout, water goal, no steps goal, sleep logged
  assert.equal(r.level, 1);
  assert.equal(points([{ done: Object.fromEntries([...Array(100)].map((_, i) => ["d" + i, true])) }], [], goals).level, 2);
  assert.equal(dayStreak([{ ...h, order: 0, done: { "2026-12-27": true, "2026-12-28": true } }]), 2);
});

test("misses: how many planned days passed before coming back", () => {
  // 20 done, 21 missed, 22 done, 23-25 missed (24 is a rest day), 26 done, 27 missed, 28 (today) open
  const h = habit({ "2026-12-20": true, "2026-12-22": true, "2026-12-24": "rest", "2026-12-26": true });
  const all = misses(h, from("2026-12-01"));
  assert.deepEqual([...all.back], [1, 2]);
  assert.equal(all.open, 1);
  assert.deepEqual([...misses(h, from("2026-12-22")).back], [2]); // only misses that began since then
});

test("misses: days off the plan are not misses", () => {
  // Mon-Fri habit: Fri 25 done, weekend off, today done
  assert.deepEqual([...misses(habit({ "2026-12-25": true, "2026-12-28": true }, [0, 1, 2, 3, 4]), from("2026-12-01")).back], []);
  assert.deepEqual({ ...misses(habit({}), from("2026-12-01")), back: 0 }, { back: 0, open: 0 });
});

test("healthSum: average, days at the goal, swing and weekday against weekend", () => {
  // Thu 24: 6, Fri 25: 8, (Sat 26 not logged), Sun 27: 10
  const L = [["2026-12-24", 6], ["2026-12-25", 8], ["2026-12-27", 10]].map(([k, v]) => ({ k, d: from(k), v }));
  const r = healthSum(L, 8);
  assert.equal(r.avg, 8);
  assert.equal(r.met, 2);
  assert.equal(r.swing, 2); // only Thu to Fri are next to each other
  assert.equal(r.week, 7);
  assert.equal(r.end, 10);
  assert.deepEqual([...r.days], [null, null, null, 6, 8, null, 10]);
});

test("healthSum: nothing logged gives no averages", () => {
  const r = healthSum([], 8);
  assert.deepEqual([r.n, r.avg, r.met, r.swing, r.week, r.end], [0, null, 0, null, null, null]);
});
