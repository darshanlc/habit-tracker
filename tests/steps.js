// Browser check (Playwright, set up as for overlap.js): node tests/steps.js http://localhost:8000/
// The man in the Steps panel: keeps changing what he does, goes to where the steps are, and rests when he should.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const b = await chromium.launch();
  const open = async (reducedMotion) => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion, serviceWorkers: "block" });
    p.setDefaultTimeout(5000);
    p.errors = [];
    p.on("pageerror", (e) => p.errors.push(e.message));
    await p.addInitScript(() => localStorage.setItem("habit-tracker-worker", "http://localhost:1/sync"));
    await p.clock.install(); // time is moved by hand, so minutes pass in a moment
    await p.goto(process.argv[2] + "#health");
    await p.clock.runFor(500);
    await p.fill("#wname", "Test");
    await p.click("#welcome .act2 .ink");
    await p.evaluate(() => document.querySelector("#csteps").scrollIntoView({ block: "center", behavior: "instant" }));
    await p.waitForTimeout(200);
    await p.clock.runFor(1000);
    return p;
  };
  const man = (p) => p.evaluate(() => {
    const w = document.querySelector("#walker"), r = w.querySelector(".w-leg").getBoundingClientRect();
    return { move: w.dataset.move, look: w.innerHTML, x: new DOMMatrix(getComputedStyle(w).transform).e, face: new DOMMatrix(getComputedStyle(w).transform).a, right: r.right };
  });
  const steps = (p, n) => p.evaluate((n) => setHealth(key(today), { steps: n }), n);

  const p = await open("no-preference"), seen = new Set();
  let same = 0, before = "";
  for (let i = 0; i < 200; i++) {
    await p.clock.runFor(500);
    const m = await man(p);
    seen.add(m.move);
    if (m.look === before) same++;
    before = m.look;
  }
  assert.ok(seen.size >= 8, "only did " + [...seen]);
  assert.equal(same, 0, "he stood frozen");
  console.log(`ok   always busy (${seen.size} different moves in 100 seconds)`);

  await steps(p, 8000);
  await p.clock.runFor(700);
  assert.ok((await man(p)).face > 0.5, "he should face the flag on the way there");
  await p.clock.runFor(8000);
  const flag = await p.evaluate(() => document.querySelector(".flag").getBoundingClientRect().left);
  for (let i = 0; i < 40; i++) {
    await p.clock.runFor(500);
    const m = await man(p);
    assert.ok(m.right < flag + 8, `${m.move} runs into the flag`);
  }
  await steps(p, 0);
  // He lands a jump first, so give him up to 1.5 seconds to set off.
  let back;
  for (let i = 0; i < 15 && !(back?.move === "running" && back.face < -0.5); i++) { await p.clock.runFor(100); back = await man(p); }
  assert.ok(back.move === "running" && back.face < -0.5, `after Reset he should turn and go back, but: ${back.move}, facing ${back.face}`);
  await p.clock.runFor(4000);
  assert.ok(Math.abs((await man(p)).x) < 80, "he should end up at the start");
  console.log("ok   goes to the flag, stops beside it, and comes back after Reset");

  await p.evaluate(() => { location.hash = "today"; });
  await p.waitForTimeout(300);
  await p.clock.runFor(500);
  const away = (await man(p)).look;
  await p.clock.runFor(3000);
  assert.equal((await man(p)).look, away, "he should stop while his page is closed");
  assert.deepEqual(p.errors, []);
  console.log("ok   rests while another page is open");

  const q = await open("reduce");
  const one = await man(q);
  await q.clock.runFor(3000);
  assert.equal((await man(q)).look, one.look, "less motion: he holds each pose");
  await q.clock.runFor(4000);
  assert.notEqual((await man(q)).move, one.move, "less motion: the pose changes now and then");
  await q.evaluate(() => localStorage.setItem("habit-tracker-scene-motion", "on"));
  await q.clock.runFor(6000);
  const a = (await man(q)).look;
  await q.clock.runFor(300);
  assert.notEqual((await man(q)).look, a, "motion turned on in the app: he moves");
  console.log("ok   less motion: still poses, unless motion was turned on in the app");
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
