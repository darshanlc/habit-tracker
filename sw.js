// Service worker: lets the page open without internet.
// Strategy "network first": online, every file comes fresh from the server and a copy is kept;
// offline, the kept copy is used. So edits show up at once while you work, and the app still opens offline.
// It keeps files only, never your habit data (that's step 4 onward).

const CACHE = "habit-tracker-v28"; // change the name to throw away old copies

// Copied on install, so the first offline visit works even for files not opened yet
const FILES = [
  "./",
  "index.html",
  "css/styles.css",
  "js/dates.js",
  "js/state.js",
  "js/db.js",
  "js/rules.js",
  "js/sample.js",
  "js/sync.js",
  "js/backup.js",
  "js/walker.js",
  "js/app.js",
  "js/offline.js",
  "fonts/Figtree-Variable.woff2",
  "fonts/Gabarito-Variable.woff2",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting(); // use the new version right away
});

self.addEventListener("activate", (e) => {
  // Delete copies made by older versions
  e.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return; // only our own files
  if (req.url.endsWith(".mp4")) return; // videos stream straight from the server (the still photo is the offline fallback)
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
