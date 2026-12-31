// Browser check (Playwright, set up as for overlap.js): node tests/drag.js http://localhost:8000/
// Drags a habit to "Not tracking" and back, at laptop and phone size. The dragged copy must stay under the pointer.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

(async () => {
  const b = await chromium.launch();
  for (const [width, height] of [[1280, 900], [390, 844]]) {
    const p = await b.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    p.setDefaultTimeout(5000);
    await p.addInitScript(() => localStorage.setItem("habit-tracker-worker", "http://localhost:1/sync"));
    await p.goto(process.argv[2]);
    await p.fill("#wname", "Test");
    await p.click("#welcome .act2 .ink");

    const count = () => p.locator("#tiles .tile").count();
    // Centre it first: on a phone the bottom bar can cover it.
    const middle = async (sel) => {
      const e = p.locator(sel).first();
      await e.evaluate((x) => x.scrollIntoView({ block: "center", behavior: "instant" }));
      const r = await e.boundingBox();
      return [r.x + r.width / 2, r.y + r.height / 2];
    };
    const drag = async (from, to) => {
      const [x, y] = await middle(from);
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + 12, y + 12);
      // How far the copy's middle is from the pointer must not change while moving.
      const gap = async (px, py) => {
        await p.mouse.move(px, py);
        await p.waitForTimeout(50);
        const r = await p.locator(".ghost").boundingBox();
        return [r.x + r.width / 2 - px, r.y + r.height / 2 - py];
      };
      const a = await gap(x + 20, y + 20), c = await gap(x - 30, y - 60);
      assert.ok(Math.hypot(a[0] - c[0], a[1] - c[1]) < 2, "the dragged copy drifted from the pointer");
      await p.mouse.move(...(await middle(to)), { steps: 3 });
      await p.mouse.up();
      await p.waitForTimeout(300);
      assert.equal(await p.locator(".ghost").count(), 0);
    };

    const n = await count();
    await drag("#tiles .grip", "#tray");
    assert.equal(await count(), n - 1);
    await drag("#tray .chip", "#tiles");
    assert.equal(await count(), n);
    console.log(`ok   drag at ${width}px`);
    await p.close();
  }
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
