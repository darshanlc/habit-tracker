// Browser check (Playwright, set up as for overlap.js): node tests/habits.js http://localhost:8000/
// Habit names: a name in use is refused, renaming keeps the history, a removed habit can come back or start fresh.
// Insights: only the habits being tracked show up.
// It runs in an empty browser and never syncs, so your own data is not touched.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  p.setDefaultTimeout(5000);
  await p.addInitScript(() => localStorage.setItem("habit-tracker-worker", "http://localhost:1/sync"));
  await p.goto(process.argv[2]);
  await p.fill("#wname", "Test");
  await p.click("#welcome .act2 .ink");

  // Each habit as "name:days done".
  const list = () => p.evaluate(() => habits().map((h) => h.name + ":" + Object.values(h.done).filter((v) => v === true).length).join(" "));
  const settle = () => p.waitForTimeout(250);
  const add = async (name) => { await p.click("#plus"); await p.fill("#fname", name); await p.click("#fsave"); await settle(); };
  const edit = (name) => p.locator("#tiles .tile", { hasText: name }).locator(".more").click();
  const rename = async (from, to) => { await edit(from); await p.fill("#fname", to); await p.click("#fsave"); await settle(); };
  const remove = async (name) => { await edit(name); await p.click("#fdel"); await settle(); };
  const START = "Read:0 Meditate:0 Learning:0";

  await add("Gym");
  await p.evaluate(() => write(habits().find((h) => h.name === "Gym").id, { done: { [key(plus(today, -1))]: true, [key(plus(today, -2))]: true } }));
  await settle();

  await add("GYM");
  assert.match(await p.textContent("#takent"), /already taken/);
  assert.equal(await p.isVisible("#tfresh"), false); // still in use: nothing to bring back
  await p.keyboard.press("Escape");

  await rename("Gym", "Swim");
  assert.equal(await list(), START + " Swim:2");
  await rename("Swim", "Gym");

  await remove("Gym");
  assert.equal(await list(), START);
  await p.click("#undo");
  await settle();
  assert.equal(await list(), START + " Gym:2");

  await remove("Gym");
  await add("Gym");
  await p.click("#tback");
  await settle();
  assert.equal(await list(), START + " Gym:2");

  await remove("Gym");
  await add("Gym");
  await p.click("#tfresh");
  await settle();
  assert.equal(await list(), START + " Gym:0");
  console.log("ok   habit names");

  // Insights shows only the habits being tracked; one set aside leaves and comes back.
  const shown = async () => {
    await p.evaluate(() => { location.hash = "insights"; });
    await settle();
    const names = await p.evaluate(() => ["#pick button", "#habs .hb span", "#hmap h3"].map((q) => [...document.querySelectorAll(q)].filter((e) => e.textContent.includes("Meditate")).length));
    await p.evaluate(() => { location.hash = "today"; });
    await settle();
    return names;
  };
  await p.evaluate(() => { for (const h of habits()) save(h.id, { done: { [key(plus(today, -1))]: true } }); });
  await settle();
  assert.deepEqual(await shown(), [1, 1, 1]);
  await p.locator("#tiles .tile", { hasText: "Meditate" }).locator(".grip").press("Enter");
  await settle();
  assert.deepEqual(await shown(), [0, 0, 0]);
  await p.locator("#tray .chip", { hasText: "Meditate" }).press("Enter");
  await settle();
  assert.deepEqual(await shown(), [1, 1, 1]);
  console.log("ok   Insights follows tracking");

  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
