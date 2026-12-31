// Tests for the checks in js/state.js that every change must pass before it is saved.
// Run: node --test tests/state.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// No IndexedDB here: saving just succeeds.
const ctx = vm.createContext({ structuredClone, setTimeout, dbPut: () => Promise.resolve(), dispatchEvent() {}, Event: class {}, CustomEvent: class {} });
for (const f of ["js/dates.js", "js/state.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), ctx);
const check = vm.runInContext("check", ctx);

const ok = (id, c) => assert.doesNotThrow(() => check(id, c));
const bad = (id, c) => assert.throws(() => check(id, c));

test("normal changes pass", () => {
  ok("read", { done: { "2026-12-28": true } });
  ok("meditate", { done: { "2026-12-27": "rest", "2026-12-28": false }, pauses: { "2026-12-01": "" } });
  ok("_reading-2026-12", { log: { "2026-12-28": { e1: { t: "general", m: 30, at: 1, n: "" } } } });
  ok("_reading-2026-12", { log: { "2026-12-28": { e1: { m: 0, n: "" } } } }); // a delete
  ok("_journal-2026", { notes: { "2026-12-28": "Good day" } });
  ok("_topics", { list: { t1: { name: "History" } } });
});

test("dates must be real YYYY-MM-DD days", () => {
  bad("read", { done: { "2026-02-30": true } });
  bad("read", { done: { "28-12-2026": true } });
  bad("_journal-2026", { notes: { tomorrow: "x" } });
});

test("values must make sense", () => {
  bad("read", { done: { "2026-12-28": "yes" } });
  bad("_reading-2026-12", { log: { "2026-12-28": { e1: { m: 2000 } } } });
  bad("_reading-2026-12", { log: { "2026-12-28": { e1: { m: -5 } } } });
  bad("habit1", { name: "" });
  bad("", { done: {} });
  bad("read", null);
});

const app = vm.runInContext("({ write, newTopic, setTopicNames, setEntry, entries, total, habits, topics })", ctx);
// Arrays from the sandbox are copied, so they compare like normal arrays.
const names = (h) => Array.from(app.topics(false, h), (t) => t.name).sort();
const flush = () => new Promise((r) => setTimeout(r, 5));

test("any habit can log time with its own dropdown", async () => {
  await app.write("gym", { name: "Gym", log: true, order: 0, done: {} });
  const legs = app.newTopic("Legs", "gym");
  await flush();
  await app.setEntry("2026-12-28", "e1", { t: legs, m: 40, at: 0, n: "" }, "gym");
  assert.equal(app.entries("2026-12-28", "gym").length, 1);
  assert.equal(app.total("2026-12-28", "gym"), 40);
  assert.equal(app.entries("2026-12-28").length, 0, "Read's log stays separate");
  assert.equal(app.habits().find((h) => h.id === "gym").done["2026-12-28"], true, "a day with an entry counts as done");
  assert.deepEqual(names("gym"), ["General", "Legs"]);
  assert.ok(!app.topics(false, "read").some((t) => t.name === "Legs"));
  app.setTopicNames("gym", ["Arms"]);
  await flush();
  assert.deepEqual(names("gym"), ["Arms", "General"]);
});

test("no habit is permanent: Read can be removed", async () => {
  await app.write("read", { gone: true });
  assert.ok(!app.habits().some((h) => h.id === "read"));
  assert.ok(app.habits(true).some((h) => h.id === "read"), "its history is kept");
});

test("planner and health changes are checked", () => {
  ok("_health-2027", { days: { "2027-01-01": { water: 4, sleep: 7.5, steps: 4200, wo: { w1: { t: "Walk", m: 30 } } } } });
  ok("_health-2027", { days: { "2027-01-01": { wo: { w1: { m: 0 } } } } }); // a delete
  ok("_planner", { name: "Darshan", scene: "night", words: { 2027: "Bloom" }, goals: { water: 8, steps: 10000 } });
  bad("_health-2027", { days: { "2027-01-01": { water: -1 } } });
  bad("_health-2027", { days: { "2027-01-01": { sleep: 30 } } });
  bad("_health-2027", { days: { "2027-02-30": { steps: 10 } } });
  ok("_planner", { name: "Darshan", welcomed: true });
  bad("_planner", { welcomed: "yes" });
  ok("_planner", { year: 2027 });
  bad("_planner", { year: 27 });
  bad("_planner", { scene: "noon" });
  bad("_planner", { words: { soon: "x" } });
  bad("_planner", { goals: { water: 0 } });
  bad("_planner", { goals: { mood: 3 } });
});

test("vision board cards are checked", () => {
  ok("_vision-2027", { items: { v1: { text: "Run a 10k", color: 2, size: "l", pos: 1 } } });
  ok("_vision-2027", { items: { v2: { img: "data:image/jpeg;base64,AAAA", text: "" } } });
  ok("_vision-2027", { items: { v1: { gone: true } } });
  bad("_vision-2027", { items: { v1: { img: "https://example.com/x.jpg" } } }); // only pictures saved inside the app
  bad("_vision-2027", { items: { v1: { img: "data:image/jpeg;base64," + "A".repeat(400001) } } });
  bad("_vision-2027", { items: { v1: { size: "xl" } } });
  bad("_vision-2027", { items: { v1: { text: "x".repeat(301) } } });
  bad("_vision-soon", { items: {} });
});

// A habit is found by its id, never by its name, so a new habit can reuse the name of a removed one.
test("a removed habit comes back with its history, and its days away are not missed", async () => {
  const run = (code) => vm.runInContext(code, ctx);
  run(`today = from("2026-12-10"); records.clear()`);
  await run(`write("h1", { name: "Gym", order: 1, done: { "2026-12-09": true } })`);
  await run(`removeHabit("h1")`);
  assert.equal(run(`habits().some((h) => h.id === "h1")`), false);
  run(`today = from("2026-12-20")`);
  await run(`write("h2", { name: "Gym", order: 2, done: {} })`);
  assert.equal(run(`Object.keys(habits().find((h) => h.name === "Gym").done).length`), 0); // the new one starts empty
  await run(`bringBack("h1")`);
  const h = JSON.parse(run(`JSON.stringify(habits().find((h) => h.id === "h1"))`));
  assert.deepEqual([h.done, h.pauses, h.paused], [{ "2026-12-09": true }, { "2026-12-10": "2026-12-20" }, false]);
});

test("a habit removed before the day was recorded is away since its last tick", async () => {
  const run = (code) => vm.runInContext(code, ctx);
  run(`today = from("2026-12-20"); records.clear()`);
  await run(`write("h1", { name: "Gym", order: 1, gone: true, done: { "2026-12-09": true, "2026-12-11": false } })`);
  await run(`bringBack("h1")`);
  assert.equal(run(`JSON.stringify(records.get("h1").pauses)`), '{"2026-12-10":"2026-12-20"}');
  await run(`write("h3", { name: "New", order: 1, gone: true, done: {} })`);
  await run(`bringBack("h3")`); // never ticked: nothing to mark
  assert.equal(run(`records.get("h3").pauses`), undefined);
});

test("every id in index.html is used once", () => {
  const ids = [...fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
});
