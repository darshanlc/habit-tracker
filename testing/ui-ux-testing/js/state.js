// The app's data, kept in memory while the page is open and saved on the device by js/db.js.
//
// Records are kept by id, in the same shape as the design artifact:
//   "read", "meditate", ...   one record per habit: { name, order, pos, color, icon, cue, mins, days, log, done, at, gone }
//                             done: { "2026-12-28": true | "rest" | false }
//                             log: true = the habit logs time with a dropdown of choices (Read does by default)
//   "_topics"                 { list: { topicId: { name, pos, gone, h: habitId } } }   the dropdown choices of every habit
//   "_reading-2026-12"        { log: { "2026-12-28": { entryId: { h: habitId, t: topicId, m: minutes, at: time, n: note } } } }
//                             entries and choices without h belong to "read" (saved before habits other than Read could log time)
//   "_journal-2026"           { notes: { "2026-12-28": "text" } }
// This is a temporary shape for the screens. The real data model is designed in step 3.

// Habits every person starts with: [id, name, colour index]. All of them can be edited or removed.
const START = [["read", "Read", 0], ["meditate", "Meditate", 1], ["learning", "Learning", 2]];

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

// ---- Checks before every write (consistency: ACID's C) ----
// A change that breaks a rule is refused whole, so bad data never reaches the device or GitHub.

const isDay = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && key(from(k)) === k;

function check(id, c) {
  const fail = (why) => { throw new Error(why); };
  if (typeof id !== "string" || !id || id.length > 100) fail("a record needs an id");
  if (!isObject(c)) fail("a change must be an object");
  // o is { "YYYY-MM-DD": value }; every key must be a real date and every value must pass ok.
  const days = (o, what, ok) => {
    if (o === undefined) return;
    if (!isObject(o)) fail(what + " must be listed by day");
    for (const [k, v] of Object.entries(o)) {
      if (!isDay(k)) fail(`${what}: "${k}" is not a YYYY-MM-DD date`);
      if (!ok(v)) fail(`${what} on ${k} is not allowed`);
    }
  };
  const entry = (e) => isObject(e) && Number.isFinite(+e.m) && +e.m >= 0 && +e.m <= 1440; // 0 minutes means deleted
  if (id.startsWith("_reading-")) days(c.log, "Reading time", (d) => isObject(d) && Object.values(d).every(entry));
  else if (id.startsWith("_journal-")) days(c.notes, "A note", (n) => typeof n === "string" && n.length <= 2000);
  else if (id[0] !== "_") {
    days(c.done, "A tick", (v) => v === true || v === "rest" || v === false);
    days(c.at, "A tick time", (v) => Number.isFinite(+v));
    days(c.pauses, "Not tracking", (v) => v === "" || isDay(v));
    if (c.log !== undefined && typeof c.log !== "boolean") fail("log must be true or false");
    if (c.name !== undefined && (typeof c.name !== "string" || !c.name.trim() || c.name.length > 60)) fail("a habit name must be 1 to 60 letters");
  }
}

// Change one record. A new record starts from base. Listeners run on the next tick, like a real database would answer.
// The screen updates at once; the record and its outbox entry are then saved on the device (js/db.js).
// When saved, a "saved" event tells js/sync.js to send it; if saving fails, "save-error" lets the screen say so.
function write(id, patch, base = {}) {
  return new Promise((resolve) =>
    setTimeout(() => {
      const old = records.get(id);
      const change = old ? structuredClone(patch) : merge(structuredClone(base), structuredClone(patch));
      try {
        check(id, change);
      } catch (e) {
        dispatchEvent(new CustomEvent("save-error", { detail: e }));
        return resolve();
      }
      const next = merge(structuredClone(old ?? {}), structuredClone(change));
      records.set(id, next);
      for (const fn of listeners) fn();
      dbPut(id, next, change).then(
        () => dispatchEvent(new Event("saved")),
        (e) => dispatchEvent(new CustomEvent("save-error", { detail: e }))
      );
      resolve();
    })
  );
}

// Read the saved records when the app opens.
async function load() {
  records = await dbLoad();
}

// Take a whole new set of records (after a sync) and redraw.
function replaceAll(map) {
  records = map;
  for (const fn of listeners) fn();
}

// ---- Habits ----

// For each habit that logs time: the days with at least one entry, and the earliest time logged
// on each day (minutes after midnight). { days: { habitId: { day: true } }, at: { habitId: { day: minutes } } }
function logDays() {
  const days = {}, at = {};
  for (const [id, r] of records) {
    if (!id.startsWith("_reading-")) continue;
    for (const [k, list] of Object.entries(r.log || {})) {
      for (const e of Object.values(list || {})) {
        if (!e || !(+e.m > 0)) continue;
        const h = e.h || "read";
        (days[h] ??= {})[k] = true;
        const t = new Date(+e.at || 0);
        if (key(t) === k) (at[h] ??= {})[k] = Math.min(at[h][k] ?? Infinity, t.getHours() * 60 + t.getMinutes());
      }
    }
  }
  return { days, at };
}

// All habits, sorted by position. Removed habits are left out unless all is true.
function habits(all) {
  const list = new Map(
    START.map(([id, name, color], i) => [id, { id, name, color, order: i, pos: i, done: {}, at: {}, cue: "", icon: id, mins: 0, days: null, log: id === "read", pauses: {}, paused: false }])
  );
  for (const [id, r] of records) {
    if (id[0] === "_") continue;
    const base = list.get(id), order = +r.order || 0;
    const pauses = isObject(r.pauses) ? r.pauses : {};
    list.set(id, {
      id,
      pauses,
      paused: Object.values(pauses).includes(""),
      name: String(r.name || "Habit"),
      order,
      pos: Number.isFinite(r.pos) ? r.pos : order,
      done: r.done || {},
      at: r.at || {},
      gone: !!r.gone,
      log: typeof r.log === "boolean" ? r.log : base ? base.log : false,
      cue: String(r.cue || ""),
      icon: r.icon || (base ? id : "any"),
      mins: +r.mins || 0,
      days: Array.isArray(r.days) && r.days.length ? r.days : null,
      color: Number.isInteger(r.color) ? r.color : base ? base.color : 0,
    });
  }
  // A habit that logs time counts as done on any day with an entry.
  const logged = logDays();
  for (const h of list.values()) {
    if (!h.log) continue;
    h.done = { ...h.done, ...logged.days[h.id] };
    h.at = { ...h.at, ...logged.at[h.id] };
  }
  return [...list.values()].filter((h) => all || !h.gone).sort((a, b) => a.pos - b.pos);
}

function save(id, patch) {
  const h = habits(true).find((x) => x.id === id);
  return write(id, patch, { name: h?.name || "Habit", order: h?.order ?? 0, color: h?.color ?? 0, done: {} });
}

// Move a habit in or out of "Tracking now". Set-aside days don't count as missed; its history stays.
function setTracking(id, on) {
  const h = habits(true).find((x) => x.id === id), tk = key(today);
  if (!h || h.paused === !on) return Promise.resolve();
  if (!on) return save(id, { pauses: { [tk]: "" } });
  const since = Object.keys(h.pauses).find((a) => h.pauses[a] === "");
  return save(id, { pauses: { [since]: tk } });
}

// True when habit h is ticked on day k by hand (not by a logged entry).
const bareTick = (k, h = "read") => records.get(h)?.done?.[k] === true;

// ---- Dropdown choices (Read's are its topics) ----

// Every habit has a "General" choice of its own; Read's has the id "general" from before.
const generalId = (h) => (h === "read" ? "general" : "g-" + h);

// All choices of every habit, by id
function allTopics() {
  const list = new Map();
  for (const [id, t] of Object.entries(records.get("_topics")?.list || {})) {
    if (t) list.set(id, { id, h: String(t.h || "read"), name: String(t.name || "Topic"), pos: +t.pos || 0, gone: !!t.gone });
  }
  return list;
}

// The choices of habit h, in order. Removed ones are left out unless all is true.
function topics(all, h = "read") {
  const list = [...allTopics().values()].filter((t) => t.h === h);
  if (!list.some((t) => t.id === generalId(h))) list.push({ id: generalId(h), h, name: "General", pos: 0 });
  return list.filter((t) => all || !t.gone).sort((a, b) => a.pos - b.pos);
}

const getTopicName = (id) => allTopics().get(id)?.name || (id === "general" || id.startsWith("g-") ? "General" : "Topic");

function setTopic(id, patch) {
  const t = allTopics().get(id);
  return write("_topics", { list: { [id]: { name: t?.name || "General", pos: t?.pos || 0, h: t?.h || (id.startsWith("g-") ? id.slice(2) : "read"), ...patch } } });
}

// Adds a choice to habit h, or brings back one with the same name. Returns its id.
function newTopic(name, h = "read") {
  const same = topics(true, h).find((t) => t.name.toLowerCase() === name.toLowerCase());
  if (same) {
    if (same.gone) setTopic(same.id, { gone: false });
    return same.id;
  }
  const t = Date.now(), id = "t" + t.toString(36) + Math.random().toString(36).slice(2, 5);
  setTopic(id, { name, pos: t, h });
  return id;
}

// Make habit h's choices match names (a list of text): add the new ones, remove the ones left out.
function setTopicNames(h, names) {
  const want = new Set(names.map((n) => n.toLowerCase()));
  for (const n of names) newTopic(n, h);
  for (const t of topics(false, h)) if (!want.has(t.name.toLowerCase()) && t.id !== generalId(h)) setTopic(t.id, { gone: true });
}

// ---- Reading entries ----

const readingId = (k) => "_reading-" + k.slice(0, 7);

// Habit h's entries on day k, oldest first. An entry with 0 minutes counts as deleted.
const entries = (k, h = "read") =>
  Object.entries(records.get(readingId(k))?.log?.[k] || {})
    .filter(([, e]) => e && +e.m > 0 && (e.h || "read") === h)
    .map(([id, e]) => ({ id, t: String(e.t), m: +e.m, at: +e.at || 0, n: String(e.n || "") }))
    .sort((a, b) => a.at - b.at);

// Total minutes habit h logged on day k
const total = (k, h = "read") => entries(k, h).reduce((n, e) => n + e.m, 0);

const setEntry = (k, id, e, h = "read") => write(readingId(k), { log: { [k]: { [id]: { ...e, h } } } });

// ---- Daily notes ----

const journalId = (k) => "_journal-" + k.slice(0, 4);
const noteOf = (k) => String(records.get(journalId(k))?.notes?.[k] || "");
const saveNote = (k, text) => write(journalId(k), { notes: { [k]: text } });
