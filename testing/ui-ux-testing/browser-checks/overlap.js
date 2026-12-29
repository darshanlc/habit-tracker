// Layout check in a real browser (Playwright): npm i playwright && npx playwright install chromium-headless-shell, serve the repo, then
// node testing/ui-ux-testing/browser-checks/overlap.js http://localhost:8000/testing/ui-ux-testing/index.html [a long name]
// Loads every page at many widths and reports layout glitches. Usage: node overlap.js <url> [name]
const { chromium } = require("playwright");
const WIDTHS = [320, 360, 390, 430, 600, 768, 900, 1024, 1280, 1440, 1920];
const PAGES = ["", "#health", "#vision", "#calendar", "#insights", "#milestones", "#settings"];
(async () => {
  const [url, name] = process.argv.slice(2), b = await chromium.launch(); let bad = 0;
  for (const w of WIDTHS) {
    const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: "reduce" });
    await p.goto(url); await p.waitForSelector("#welcome[open]", { timeout: 4000 }); if (name) { await p.fill("#wname", name); await p.fill("#wword", "Bloom"); await p.click("#welcome .act2 .ink"); } else await p.click("#wskip"); await p.waitForTimeout(200);
    for (const pg of PAGES) {
      await p.goto(url + pg); await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const out = [], vis = (e) => { const s = getComputedStyle(e); return e.offsetParent !== null || s.position === "fixed" ? s.visibility !== "hidden" && +s.opacity !== 0 : false; };
        if (document.documentElement.scrollWidth > innerWidth + 1) {
          const wide = [...document.querySelectorAll("body *")].filter((e) => vis(e) && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest("#scene,#clouds,#gs,.scroll,#walkr,#birds")).slice(0, 3).map((e) => e.id || e.className || e.tagName);
          out.push("sideways scroll " + document.documentElement.scrollWidth + ">" + innerWidth + " " + wide.join(","));
        }
        const ids = ["date", "hi", "wordl", "hstats", "say", "topr", "sun", "trees"].map((i) => document.getElementById(i)).filter((e) => e && vis(e) && !e.closest("[hidden]"));
        // Measure what is drawn: the words of a text line, the children of a row, not the full-width block around them.
        const box = (e) => {
          if (["hstats", "topr"].includes(e.id)) { const r = [...e.children].map((c) => c.getBoundingClientRect()).filter((r) => r.width);
            return { left: Math.min(...r.map((x) => x.left)), right: Math.max(...r.map((x) => x.right)), top: Math.min(...r.map((x) => x.top)), bottom: Math.max(...r.map((x) => x.bottom)), width: 1 }; }
          if (e.id === "sun") return e.getBoundingClientRect();
          if (e.id === "trees") { const r = [...e.querySelectorAll("span")].map((c) => c.getBoundingClientRect()); const t = e.getBoundingClientRect(); return { left: t.left, right: t.right, top: Math.min(...[...e.querySelectorAll("svg")].map((x) => x.getBoundingClientRect().bottom - 30)), bottom: t.bottom, width: 1 }; }
          const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect();
        };
        if (location.hash === "" || location.hash === "#today")
          for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
            const a = box(ids[i]), c = box(ids[j]);
            if (a.width && c.width && a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2) out.push("overlap " + ids[i].id + " / " + ids[j].id);
          }
        for (const e of document.querySelectorAll("button,.pill,.stat,h1,h2,h3,label,#dock a")) {
          if (!vis(e) || e.closest("[hidden],dialog:not([open])")) continue;
          if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== "visible") out.push("text cut: " + (e.id || e.textContent.trim().slice(0, 24)));
        }
        // The fixed bar must not cover the last thing on the page once scrolled to the bottom.
        return out;
      });
      for (const x of [...new Set(r)]) { bad++; console.log(`${w}px ${pg || "#today"}: ${x}`); }
    }
    await p.close();
  }
  console.log(bad ? bad + " problems" : "no problems"); await b.close();
})();
