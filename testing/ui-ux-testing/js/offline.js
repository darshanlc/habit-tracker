// Offline: register the service worker (sw.js), a background script that keeps a copy of the page's files.
// Service workers only run over http:// or https://, so opening index.html as a file skips this.
// To test: run `python3 -m http.server` in the project folder and open http://localhost:8000/testing/ui-ux-testing/
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js");
}
