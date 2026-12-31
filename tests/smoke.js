// Smoke test: does the app start and draw every page without crashing?
// Run: node tests/smoke.js
// It loads the scripts in the same order as index.html, with a pretend browser where every element accepts anything.
// It checks nothing about looks or numbers (rules.test.js checks the numbers).
const fs = require("fs");
const path = require("path");

const dir = __dirname;
const files = ["js/dates.js", "js/state.js", "js/db.js", "js/rules.js", "js/sample.js", "js/sync.js", "js/backup.js", "js/walker.js", "js/app.js"];
const code = files.map((f) => fs.readFileSync(path.join(dir, "..", f), "utf8"));

// app.js is wrapped in { }; just before its last "}", hand its inner functions out to this test.
const app = code.pop();
code.push(app.slice(0, app.lastIndexOf("}")) + "\n;__api = {drawToday, drawHero, drawHealth, drawVision, drawCalendar, drawInsights, drawMilestones, setDemo: (v) => { demo = v }};\n}");

// A fake element: any property or call gives back another fake element.
const make = () =>
  new Proxy(function () {}, {
    get(t, k) {
      if (k === Symbol.iterator) return function* () {};
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === "then") return undefined;
      if (["textContent", "value", "innerHTML", "className", "id", "hash", "key"].includes(k)) return "";
      if (["length", "offsetWidth", "offsetHeight", "clientWidth", "scrollTop", "selectedIndex"].includes(k)) return 0;
      // Looks empty when looped over, but children[i] still gives an element, as if the page had drawn it.
      if (k === "children" || k === "childNodes") return new Proxy([], { get: (a, i) => (i in a ? a[i] : /^\d+$/.test(i) ? make() : undefined) });
      if (["matches", "open", "hidden", "disabled"].includes(k)) return false;
      if (k === "querySelectorAll") return () => [];
      if (k === "dataset") return {};
      if (k === "style") return { setProperty() {} };
      return make();
    },
    apply: () => make(),
    construct: () => make(),
    set: () => true,
  });

const browser = {
  document: make(), window: {}, location: { hash: "" }, innerWidth: 1000, innerHeight: 800,
  matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {},
  setInterval() {}, requestAnimationFrame() {}, ResizeObserver: class { observe() {} }, IntersectionObserver: class { observe() {} }, getComputedStyle: () => ({ gridTemplateColumns: "1px 1px", gridAutoRows: "6px" }), navigator: {},
  // No IndexedDB here, so loading and saving fail and the app keeps working in memory, as it must.
  dispatchEvent() {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, prompt: () => null,
};
const names = Object.keys(browser);
const body = "let __api;\n" + code.join("\n;\n") + "\n;return {api: __api, habits, save, stats, key, today, setHealth, addWorkout, setVision};";
const run = new Function(...names, body);

let failed = false;
function check(label, fn) {
  try { fn(); console.log("ok  ", label); } catch (e) { failed = true; console.log("FAIL", label, "-", e.message, (e.stack.split("\n")[1]||"").trim()); }
}

(async () => {
  const t = run(...Object.values(browser));
  const drawAll = () => {
    const list = t.habits();
    t.api.drawToday(list); t.api.drawHero(list); t.api.drawHealth(); t.api.drawVision(); t.api.drawCalendar(list); t.api.drawInsights(list); t.api.drawMilestones(list);
  };
  check("all 6 pages draw with no data", drawAll);

  await t.save("meditate", { done: { [t.key(t.today)]: true } });
  check("a tick is kept in memory", () => {
    if (t.stats(t.habits().find((h) => h.id === "meditate")).cur !== 1) throw new Error("Meditate streak should be 1");
  });
  check("all 6 pages draw with a tick", drawAll);

  await t.setHealth(t.key(t.today), { water: 3, sleep: 7, steps: 4200 });
  await t.addWorkout(t.key(t.today), "Walk", 30);
  check("Health draws with water, sleep, steps and a workout", drawAll);
  await t.setVision(t.today.getFullYear(), { v1: { text: "Run a 10k", color: 2, size: "l", pos: 1 } });
  check("Vision board draws with a card", drawAll);

  t.api.setDemo(true);
  check("Insights draws with sample data", drawAll);

  process.exit(failed ? 1 : 0);
})();
