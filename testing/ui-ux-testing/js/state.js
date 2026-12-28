// The app's data, kept in memory.
// shortcut: a reload clears everything. Saving comes later, built from scratch in js/db.js (step 4).
//
// Records are kept by id, in the same shape as the design artifact:
//   "read", "meditate", ...   one record per habit: { name, order, pos, color, icon, cue, mins, days, done, at, gone }
//                             done: { "2026-12-28": true | "rest" | false }
//   "_topics"                 { list: { topicId: { name, pos, gone } } }
//   "_reading-2026-12"        { log: { "2026-12-28": { entryId: { t: topicId, m: minutes, at: time, n: note } } } }
//   "_journal-2026"           { notes: { "2026-12-28": "text" } }
// This is a temporary shape for the screens. The real data model is designed in step 3.

// Habits every person starts with: [id, name, colour index]
const START = [["read", "Read", 0], ["meditate", "Meditate", 1], ["learning", "Learning", 2]];

// Habits that can't be removed
const LOCK = ["read", "meditate"];

let records = new Map();
const listeners = [];

// Run fn after every change, so the screen can redraw.
function onChange(fn) {
  listeners.push(fn);
}

const isObject = (v) => v && typeof v === "object" && !Array.isArray(v);

// Copy b into a, going inside nested objects, so { done: { day: true } } adds one day without wiping the others.
function merge(a, b) {
  for (const [k, v] of Object.entries(b)) a[k] = isObject(v) && isObject(a[k]) ? merge(a[k], v) : v;
  return a;
}

// Change one record. A new record starts from base. Listeners run on the next tick, like a real database would answer.
function write(id, patch, base = {}) {
  return new Promise((resolve) =>
    setTimeout(() => {
      records.set(id, merge(structuredClone(records.get(id) ?? base), structuredClone(patch)));
      for (const fn of listeners) fn();
      resolve();
    })
  );
}

// ---- Habits ----

// Days with at least one reading entry, and the earliest time read on each day (minutes after midnight).
function readingDays() {
  const days = {}, at = {};
  for (const [id, r] of records) {
    if (!id.startsWith("_reading-")) continue;
    for (const [k, list] of Object.entries(r.log || {})) {
      for (const e of Object.values(list || {})) {
        if (!e || !(+e.m > 0)) continue;
        days[k] = true;
        const t = new Date(+e.at || 0);
        if (key(t) === k) at[k] = Math.min(at[k] ?? Infinity, t.getHours() * 60 + t.getMinutes());
      }
    }
  }
  return { days, at };
}

// All habits, sorted by position. Removed habits are left out unless all is true.
function habits(all) {
  const list = new Map(
    START.map(([id, name, color], i) => [id, { id, name, color, order: i, pos: i, done: {}, at: {}, cue: "", icon: id, mins: 0, days: null }])
  );
  for (const [id, r] of records) {
    if (id[0] === "_") continue;
    const base = list.get(id), order = +r.order || 0;
    list.set(id, {
      id,
      name: String(r.name || "Habit"),
      order,
      pos: Number.isFinite(r.pos) ? r.pos : order,
      done: r.done || {},
      at: r.at || {},
      gone: !!r.gone && !LOCK.includes(id),
      cue: String(r.cue || ""),
      icon: r.icon || (base ? id : "any"),
      mins: +r.mins || 0,
      days: Array.isArray(r.days) && r.days.length ? r.days : null,
      color: Number.isInteger(r.color) ? r.color : base ? base.color : 0,
    });
  }
  // Read counts as done on any day with a reading entry.
  const reading = readingDays(), read = list.get("read");
  read.done = { ...read.done, ...reading.days };
  read.at = { ...read.at, ...reading.at };
  return [...list.values()].filter((h) => all || !h.gone).sort((a, b) => a.pos - b.pos);
}

function save(id, patch) {
  const h = habits(true).find((x) => x.id === id);
  return write(id, patch, { name: h?.name || "Habit", order: h?.order ?? 0, color: h?.color ?? 0, done: {} });
}

// True when Read is ticked on day k by hand (not by a reading entry).
const bareTick = (k) => records.get("read")?.done?.[k] === true;

// ---- Reading topics ----

function topics(all) {
  const list = new Map([["general", { id: "general", name: "General", pos: 0 }]]);
  for (const [id, t] of Object.entries(records.get("_topics")?.list || {})) {
    if (t) list.set(id, { id, name: String(t.name || "Topic"), pos: +t.pos || 0, gone: !!t.gone });
  }
  return [...list.values()].filter((t) => all || !t.gone).sort((a, b) => a.pos - b.pos);
}

const getTopicName = (id) => topics(true).find((t) => t.id === id)?.name || "Topic";

function setTopic(id, patch) {
  const t = topics(true).find((x) => x.id === id);
  return write("_topics", { list: { [id]: { name: t?.name || "Topic", pos: t?.pos || 0, ...patch } } });
}

// Adds a topic, or brings back one with the same name. Returns its id.
function newTopic(name) {
  const same = topics(true).find((t) => t.name.toLowerCase() === name.toLowerCase());
  if (same) {
    if (same.gone) setTopic(same.id, { gone: false });
    return same.id;
  }
  const t = Date.now(), id = "t" + t.toString(36);
  setTopic(id, { name, pos: t });
  return id;
}

// ---- Reading entries ----

const readingId = (k) => "_reading-" + k.slice(0, 7);

// The entries of day k, oldest first. An entry with 0 minutes counts as deleted.
const entries = (k) =>
  Object.entries(records.get(readingId(k))?.log?.[k] || {})
    .filter(([, e]) => e && +e.m > 0)
    .map(([id, e]) => ({ id, t: String(e.t), m: +e.m, at: +e.at || 0, n: String(e.n || "") }))
    .sort((a, b) => a.at - b.at);

// Total minutes read on day k
const total = (k) => entries(k).reduce((n, e) => n + e.m, 0);

const setEntry = (k, id, e) => write(readingId(k), { log: { [k]: { [id]: e } } });

// ---- Daily notes ----

const journalId = (k) => "_journal-" + k.slice(0, 4);
const noteOf = (k) => String(records.get(journalId(k))?.notes?.[k] || "");
const saveNote = (k, text) => write(journalId(k), { notes: { [k]: text } });
