// Browser check (Playwright, set up as for overlap.js): node tests/insights.js http://localhost:8000/
// Insights for one habit fit every kind of habit, and each health measure has insights of its own.
// It runs in an empty browser and never syncs, so your own data is not touched.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(5000);
  await p.addInitScript(() => localStorage.setItem("habit-tracker-worker", "http://localhost:1/sync"));
  await p.goto(process.argv[2]);
  await p.fill("#wname", "Test");
  await p.click("#welcome .act2 .ink");
  const settle = () => p.waitForTimeout(300);
  const text = () => p.evaluate(() => document.getElementById("v-insights").innerText);
  const pick = async (box, name) => { await p.locator(box + " button", { hasText: name }).click(); await settle(); };
  const shown = () => p.evaluate(() => [...document.querySelectorAll("#charts h2")].filter((e) => e.offsetParent).map((e) => e.textContent));

  // Nothing logged yet: both tabs say what to do next.
  await p.evaluate(() => { location.hash = "insights"; });
  await settle();
  assert.match(await text(), /Tick a habit on Today/);
  await pick("#itab", "Health");
  for (const m of ["Sleep", "Water", "Steps", "Workouts"]) {
    await pick("#hpick", m);
    assert.match(await text(), new RegExp("Nothing logged for " + m.toLowerCase() + " yet"));
  }

  // Guitar logs time, Gym is planned on 3 weekdays, Walk was ticked for the first time today, Meditate never.
  await p.evaluate(async () => {
    const T = Date.now() - 200 * 864e5, day = (i) => key(plus(today, -i));
    const done = (test) => Object.fromEntries([...Array(60)].map((_, i) => i + 1).filter(test).map((i) => [day(i), true]));
    await save("guitar", { name: "Guitar", order: T, log: true, done: done((i) => i % 5) });
    await save("gym", { name: "Gym", order: T + 1, days: [0, 2, 4], done: done((i) => [0, 2, 4].includes(wd(plus(today, -i))) && i % 4) });
    await save("walk", { name: "Walk", order: T + 2, done: { [day(0)]: true } });
    for (let i = 1; i < 40; i++) if (i % 5) await setEntry(day(i), "e" + i, { t: "g-guitar", m: 20 + i, at: plus(today, -i).getTime() + 7 * 36e5, n: "" }, "guitar");
  });
  await settle();
  await pick("#itab", "Habits");

  // The same cards for every habit; a habit that logs time only adds to them.
  const general = ["What stands out", "Completion by week", "Where your days went", "Last 4 weeks", "Your week by day", "Getting back after a miss", "Longest streaks", "When you tick", "Habit strength", "Your year"];
  for (const h of ["Gym", "Walk"]) {
    await pick("#pick", h);
    assert.deepEqual((await shown()).sort(), [...general].sort(), h);
  }
  await pick("#pick", "Guitar");
  const guitar = await shown();
  for (const c of [...general, "Guitar: time logged", "How long at a time", "Where it went over time"]) assert.ok(guitar.includes(c), "Guitar: " + c);
  assert.doesNotMatch((await text()).replace(/\bRead\b/g, ""), /\bread|\btopic/i); // "Read" itself is a habit button
  await pick("#pick", "Meditate");
  assert.match(await text(), /No ticks for Meditate yet/);

  // Days off the plan are not counted as missed.
  await pick("#pick", "Gym");
  const [split, real] = await p.evaluate(() => [
    [...document.querySelectorAll("#split li b")].reduce((n, e) => n + +e.textContent, 0),
    rate([habits().find((h) => h.name === "Gym")], plus(today, -365), today).of,
  ]);
  assert.equal(split, real);
  console.log("ok   one habit, any kind");

  // Each health measure has its own cards, and one logged day is enough to draw them.
  const health = () => p.evaluate(() => [...document.querySelectorAll("#hcards h2")].map((e) => e.textContent));
  await p.evaluate(() => setHealth(key(plus(today, -1)), { sleep: 7, water: 5, steps: 6000, wo: { w1: { t: "Walk", m: 30 } } }));
  await settle();
  await pick("#itab", "Health");
  for (const m of ["Sleep", "Water", "Steps", "Workouts"]) {
    await pick("#hpick", m);
    assert.ok((await health()).length >= 2, m + " with one day");
    assert.doesNotMatch(await text(), /NaN|undefined|Infinity|null/, m);
  }
  await p.evaluate(async () => {
    for (let i = 1; i < 50; i++) await setHealth(key(plus(today, -i)), { sleep: 6 + (i % 4), water: 3 + (i % 7), steps: 3000 + (i % 9) * 1000, wo: i % 3 ? {} : { w1: { t: i % 2 ? "Walk" : "Gym", m: 45 } } });
  });
  await settle();
  const cards = {
    Sleep: ["Last 30 nights", "How long your nights are", "Habits the day after", "Weeknights and weekends"],
    Water: ["An average day", "How close you get", "Your week by day", "Workout days"],
    Steps: ["Last 30 days", "How active your days are", "Your week by day", "Weekdays and weekends"],
    Workouts: ["Minutes each week", "What you do", "Your workout days", "Weeks at your goal"],
  };
  for (const [m, want] of Object.entries(cards)) {
    await pick("#hpick", m);
    assert.deepEqual(await health(), want, m);
    for (const s of ["4 weeks", "12 weeks", "1 year"]) {
      await pick("#span", s);
      assert.doesNotMatch(await text(), /NaN|undefined|Infinity|null/, m + ", " + s);
    }
  }
  assert.deepEqual(errors, []);
  console.log("ok   health, one view per measure");
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
