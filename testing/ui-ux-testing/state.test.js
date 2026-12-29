// Tests for the checks in js/state.js that every change must pass before it is saved.
// Run: node --test testing/ui-ux-testing/state.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// No IndexedDB here: saving just succeeds.
const ctx = vm.createContext({ structuredClone, setTimeout, dbPut: () => Promise.resolve(), dispatchEvent() {}, Event: class {}, CustomEvent: class {} });
for (const f of ["js/dates.js", "js/state.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, f), "utf8"), ctx);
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
