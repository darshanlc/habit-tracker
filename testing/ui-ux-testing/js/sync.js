// Sends this device's saved changes (the outbox in js/db.js) to the sync Worker, which writes them
// into data.json in the private GitHub repository and answers with all the records, so changes
// made on other devices arrive here too.
//
// When it syncs: a moment after each change, when the app opens, when it comes back on screen,
// when the internet comes back, when it leaves the screen, and on "Sync now".

// To test against a Worker running on this Mac: localStorage.setItem("habit-tracker-worker", "http://localhost:8787/sync")
// The test copy (under testing/) never syncs to the real Worker, only to one set this way.
const WORKER_URL = localStorage.getItem("habit-tracker-worker") || (TEST_COPY ? "" : "https://sync-worker.lc-habit-tracker.workers.dev/sync");
// shortcut: the app key sits in this browser's localStorage; anyone using this browser profile can read it. Fine for my own devices.
const KEY_NAME = "habit-tracker-app-key";

let syncing = false, again = false, timer;
const syncMsg = (t) => (document.getElementById("syncmsg").textContent = t);
const changes = (n) => `${n} change${n === 1 ? "" : "s"}`;

function syncSoon(ms = 1500) {
  clearTimeout(timer);
  timer = setTimeout(syncData, ms);
}

async function syncData() {
  if (syncing) return void (again = true);
  syncing = true;
  try {
    const waiting = await dbOutbox();
    const key = localStorage.getItem(KEY_NAME);
    if (!WORKER_URL) return syncMsg("Test copy: saved on this device only. Sync is off here.");
    if (!key) return syncMsg(`Saved on this device${waiting.length ? `, ${changes(waiting.length)} not synced` : ""}. Add your app key to sync.`);
    if (!navigator.onLine) return syncMsg(`Offline. ${waiting.length ? changes(waiting.length) + " waiting" : "Saved on this device"}.`);
    syncMsg(waiting.length ? `Syncing ${changes(waiting.length)}…` : "Checking for changes…");
    const res = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-App-Key": key },
      body: JSON.stringify({ changes: waiting.map(({ id, patch }) => ({ id, patch })) }),
    });
    if (res.status === 401) {
      localStorage.removeItem(KEY_NAME);
      return syncMsg("That app key wasn't accepted. Tap Sync now to enter it again.");
    }
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.status);
    const { records: server } = await res.json();
    replaceAll(await dbSynced(waiting.map((c) => c.key), server || {}));
    syncMsg(`Synced at ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`);
  } catch (e) {
    const n = (await dbOutbox().catch(() => [])).length;
    syncMsg(`Couldn't sync (${e.message || e}). ${n ? changes(n) + " waiting, " : ""}will try again.`);
    syncSoon(60000);
  } finally {
    syncing = false;
    if (again) (again = false), syncSoon(0);
  }
}

document.getElementById("syncnow").onclick = () => {
  if (!localStorage.getItem(KEY_NAME)) {
    // shortcut: a plain prompt() for the key; a settings screen can replace it later.
    const key = prompt("Your app key (the APP_KEY secret set on the Worker):")?.trim();
    if (!key) return;
    localStorage.setItem(KEY_NAME, key);
  }
  syncData();
};

addEventListener("saved", () => syncSoon());
addEventListener("online", () => syncData());
addEventListener("save-error", () => syncMsg("Couldn't save on this device. Changes since the last save may be lost on reload."));
document.addEventListener("visibilitychange", () => syncData());
