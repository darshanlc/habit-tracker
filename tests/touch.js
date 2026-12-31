// Browser check (Playwright, set up as for overlap.js): node tests/touch.js http://localhost:8000/
// A finger on a phone-sized screen: dragging the sleep dial must follow the curve and must not scroll the page. Vision cards move with buttons.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true, reducedMotion: "reduce", serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("habit-tracker-worker", "http://localhost:1/sync"));
  const p = await ctx.newPage();
  p.setDefaultTimeout(5000);
  await p.goto(process.argv[2] + "#health");
  await p.fill("#wname", "Test");
  await p.click("#welcome .act2 .ink");
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, q) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: q ? [q] : [] });
  const scrolled = () => p.evaluate(() => scrollY);
  const saved = () => p.evaluate(() => healthOf(key(today)).sleep);

  // Where a number of hours sits on the drawn curve
  const spots = async () => {
    await p.evaluate(() => document.querySelector(".dial").scrollIntoView({ block: "center", behavior: "instant" }));
    await p.waitForTimeout(200);
    const r = await p.locator(".dial svg").boundingBox(), k = r.width / 120;
    return (h) => { const t = Math.PI * (1 - h / 12); return { x: r.x + k * (60 + 50 * Math.cos(t)), y: r.y + k * (62 - 50 * Math.sin(t)) }; };
  };
  for (const [from, to] of [[1, 5], [11, 7.5], [6, 10], [3, 0], [9, 12]]) {
    const at = await spots(), top = await scrolled();
    await touch("touchStart", at(from));
    for (let i = 1; i <= 16; i++) { await touch("touchMove", at(from + ((to - from) * i) / 16)); await p.waitForTimeout(16); }
    await touch("touchEnd");
    await p.waitForTimeout(150);
    assert.equal(await saved(), to, `dragged from ${from} to ${to}`);
    assert.equal(await p.textContent("#snum"), String(to));
    assert.equal(await scrolled(), top, `the page scrolled while dragging from ${from} to ${to}`);
  }
  console.log("ok   the dial follows the finger and the page stays still");

  // The rest of the card still scrolls the page.
  const at = await spots(), top = await scrolled(), mid = { x: at(0).x + 90, y: at(0).y + 45 };
  await touch("touchStart", mid);
  for (let i = 1; i <= 10; i++) { await touch("touchMove", { x: mid.x, y: mid.y - i * 15 }); await p.waitForTimeout(16); }
  await touch("touchEnd");
  await p.waitForTimeout(300);
  assert.ok((await scrolled()) > top + 50, "swiping beside the dial should scroll the page");
  assert.equal(await saved(), 12);
  console.log("ok   swiping beside the dial still scrolls");

  await p.focus("#sleep");
  await p.keyboard.press("ArrowLeft");
  await p.waitForTimeout(150);
  assert.equal(await saved(), 11.5);
  console.log("ok   the arrow keys still work");
  // Vision board: dragging needs a mouse, so the card's dialog has buttons.
  await p.evaluate(() => { location.hash = "vision"; });
  for (const t of ["One", "Two", "Three"]) {
    await p.tap("#vaddt");
    await p.fill("#vtext", t);
    await p.tap("#vsheet .act2 .ink");
    await p.locator(".vcard", { hasText: t }).waitFor();
  }
  const order = () => p.evaluate(() => visionOf(today.getFullYear()).map((v) => v.text).join());
  await p.locator(".vcard", { hasText: "Three" }).locator(".vmore").tap();
  await p.tap("#vback");
  await p.locator("#vplace", { hasText: "2 of 3" }).waitFor();
  assert.equal(await order(), "One,Three,Two");
  await p.fill("#vtext", "Third");
  await p.tap("#vsheet .act2 .ink");
  await p.waitForTimeout(200);
  assert.equal(await order(), "One,Third,Two", "saving the words must keep the new place");
  console.log("ok   vision cards move with buttons");
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
