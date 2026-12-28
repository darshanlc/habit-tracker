// Tests for the checks in js/state.js that every change must pass before it is saved.
// Run: node --test testing/ui-ux-testing/state.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ctx = vm.createContext({ structuredClone, setTimeout });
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
