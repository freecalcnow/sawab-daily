/* Sawab Daily service worker — cache-first, offline for every page.
   skipWaiting + clients.claim: a new version takes over on the next load,
   with no action from the visitor. Registration itself still happens only
   after the visitor's first tap (see assets/app.js) — never on load. */
var CACHE = "sawab-daily-v16";
var FILES = [
  "./",
  "index.html",
  "dhikr.html",
  "verse.html",
  "duas.html",
  "prayer.html",
  "qibla.html",
  "quest.html",
  "reminders.html",
  "recite.html",
  "learn.html",
  "namaz.html",
  "sleep.html",
  "manifest.json",
  "assets/style.css",
  "assets/app.js",
  "assets/data.js",
  "assets/progress.js",
  "assets/dhikr.js",
  "assets/prayer.js",
  "assets/qibla.js",
  "assets/quest.js",
  "assets/quest3d.js",
  "assets/reminders.js",
  "assets/names.js",
  "assets/recite.js",
  "assets/learn.js",
  "assets/namaz.js",
  "assets/namaz-i18n.js",
  "assets/sleep.js",
  "assets/sleep-i18n.js",
  "assets/poses/pose-niyyah.jpg",
  "assets/poses/pose-takbir.jpg",
  "assets/poses/pose-qiyam.jpg",
  "assets/poses/pose-ruku.jpg",
  "assets/poses/pose-qawmah.jpg",
  "assets/poses/pose-sajda.jpg",
  "assets/poses/pose-jalsa.jpg",
  "assets/poses/pose-tashahhud.jpg",
  "assets/poses/pose-tasleem.jpg",
  "assets/icon-192.png",
  "assets/icon-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      }).catch(function () { return caches.match("index.html"); });
    })
  );
});
