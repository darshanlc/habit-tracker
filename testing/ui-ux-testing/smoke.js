// Smoke test: run with `node testing/ui-ux-testing/smoke.js`. Runs app.js against a fake browser where every element accepts anything.
// Catches crashes from the stubs (calling missing functions, wrong return shapes) on all 4 pages.
const fs = require("fs");
const src = fs.readFileSync(process.argv[2] || require("path").join(__dirname, "js/app.js"), "utf8");
const make = () => {
  const fn = function () {};
  return new Proxy(fn, {
    get(t, k) {
      if (k === Symbol.iterator) return function* () {};
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === "then") return undefined;
      if (["textContent", "value", "innerHTML", "className", "id", "hash", "key"].includes(k)) return "";
      if (["length", "offsetWidth", "offsetHeight", "clientWidth", "scrollTop", "selectedIndex"].includes(k)) return 0;
      if (k === "children" || k === "childNodes") return [];
      if (k === "matches" || k === "open" || k === "hidden" || k === "disabled") return false;
      if (k === "querySelectorAll") return () => [];
      if (k === "dataset" || k === "style") return {};
      return make();
    },
    apply() { return make(); },
    construct() { return make(); },
    set() { return true; },
  });
};
const doc = make();
const ctx = {
  document: doc, window: {}, location: { hash: "" }, innerWidth: 1000, innerHeight: 800,
  matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {},
  setInterval() {}, setTimeout: (f) => 0, clearTimeout() {}, requestAnimationFrame() {},
  ResizeObserver: class { observe() {} }, navigator: {}, AudioContext: undefined,
  structuredClone, Date, Math, JSON, Map, Set, Promise, Object, Array, String, Number, console,
};
const body = src.slice(0, src.lastIndexOf("}")) + "\n;return {drawToday, drawCalendar, drawInsights, drawMilestones, habits};\n}";
const run = new Function(...Object.keys(ctx), body);
const app = run(...Object.values(ctx));
let ok = true;
for (const h of ["today", "calendar", "insights", "milestones"]) {
  ctx.location.hash = "#" + h;
  try { const l = app.habits(); app.drawToday(l); app.drawCalendar(l); app.drawInsights(l); app.drawMilestones(l); console.log("ok", h); }
  catch (e) { ok = false; console.log("FAIL", h, e.message); }
}
process.exit(ok ? 0 : 1);
