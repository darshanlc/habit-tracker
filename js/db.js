// Saves the app's records on this device, in IndexedDB, so they survive a reload and work offline.
//
// Two stores:
//   records  one value per record id, the same shape state.js keeps in memory
//   outbox   changes not yet sent to the sync Worker: { id, patch, at }, oldest first
//
// A change and its outbox entry are written in one transaction: both are saved or neither is
// (atomicity). The transaction's complete event means the browser has stored them (durability).

// The copy under testing/ keeps its own data, so trying things there never touches the real app's data.
const TEST_COPY = /\/testing\//.test(location.pathname);
const DB_NAME = TEST_COPY ? "habit-tracker-test" : "habit-tracker";
let opening;

function openDb() {
  return (opening ??= new Promise((ok, fail) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("records");
      req.result.createObjectStore("outbox", { autoIncrement: true });
    };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  }));
}

// Runs fill(stores) inside one transaction; resolves with what fill returns once the transaction completes.
async function inTransaction(mode, fill) {
  const db = await openDb();
  return new Promise((ok, fail) => {
    const tx = db.transaction(["records", "outbox"], mode);
    let result;
    tx.oncomplete = () => ok(result);
    tx.onerror = tx.onabort = () => fail(tx.error);
    // If fill fails half way, abort, so none of its writes are kept (atomicity).
    Promise.resolve(fill(tx.objectStore("records"), tx.objectStore("outbox"))).then((r) => (result = r), () => tx.abort());
  });
}

const request = (req) => new Promise((ok, fail) => ((req.onsuccess = () => ok(req.result)), (req.onerror = () => fail(req.error))));

// All saved records, as a Map of id → record.
function dbLoad() {
  return inTransaction("readonly", async (records) => {
    const [keys, values] = await Promise.all([request(records.getAllKeys()), request(records.getAll())]);
    return new Map(keys.map((k, i) => [k, values[i]]));
  });
}

// Save one record and the change that made it, together.
function dbPut(id, value, patch) {
  return inTransaction("readwrite", (records, outbox) => {
    records.put(value, id);
    outbox.add({ id, patch, at: Date.now() });
  });
}

// Changes waiting to be sent, oldest first: [{ key, id, patch }]
function dbOutbox() {
  return inTransaction("readonly", async (records, outbox) => {
    const [keys, values] = await Promise.all([request(outbox.getAllKeys()), request(outbox.getAll())]);
    return keys.map((key, i) => ({ key, id: values[i].id, patch: values[i].patch }));
  });
}

// After a sync: drop the changes the Worker saved, take the Worker's records as the truth, then
// re-apply any change made while the sync was on its way (it is newer than what the Worker has).
// One transaction, so a crash half way leaves the old state, never a mix.
function dbSynced(sentKeys, server) {
  return inTransaction("readwrite", async (records, outbox) => {
    for (const k of sentKeys) outbox.delete(k);
    const out = new Map(Object.entries(server));
    for (const c of await request(outbox.getAll())) out.set(c.id, merge(structuredClone(out.get(c.id) ?? {}), structuredClone(c.patch)));
    records.clear();
    for (const [id, v] of out) records.put(v, id);
    return out;
  });
}
