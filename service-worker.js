importScripts('./push-worker.js');
const CACHE_NAME = "rfl-f1-league-calendar-4ae61c04f4";
const APP_FILES = [
  "./",
  "./index.html",
  "./content-guard.js",
  "./backend-config.js",
  "./friends.js",
  "./push.js",
  "./push-worker.js",
  "./startup.js",
  "./intro.css",
  "./paddock.css",
  "./paddock.js",
  "./season.css",
  "./training.css",
  "./racing.js",
  "./season.js",
  "./track.js",
  "./assets/vendor/three.min.js",
  "./assets/vendor/nav.woff2",
  "./assets/vendor/space.woff2",
  "./liveries.js",
  "./steering-wheel.js",
  "./race-display.js",
  "./assets/rfl-timing.png",
  "./assets/cars/mclaren.png",
  "./assets/cars/ferrari.png",
  "./assets/cars/red-bull.png",
  "./assets/cars/mercedes.png",
  "./assets/cars/aston-martin.png",
  "./assets/cars/alpine.png",
  "./assets/cars/haas.png",
  "./assets/cars/racing-bulls.png",
  "./assets/cars/williams.png",
  "./assets/cars/audi.png",
  "./assets/cars/cadillac.png",
  "./paddock3d.js",
  "./handling.js",
  "./assets/engine-v8.js",
  "./motors.js",
  "./telemetry.css",
  "./training.js",
  "./assets/grid-2027.png",
  "./assets/fernando-alonso.png",
  "./assets/rfl-grid-153.webp",
  "./assets/midnight-153.webp",
  "./assets/circuits/ae-2009-0.webp",
  "./assets/circuits/be-1925-0.webp",
  "./assets/circuits/be-1925-1.webp",
  "./assets/circuits/bh-2002-0.webp",
  "./assets/circuits/bh-2002-1.webp",
  "./assets/circuits/ca-1978-0.webp",
  "./assets/circuits/ca-1978-1.webp",
  "./assets/circuits/cn-2004-0.webp",
  "./assets/circuits/cn-2004-1.webp",
  "./assets/circuits/data.js",
  "./assets/circuits/display.ttf",
  "./assets/circuits/guide.js",
  "./assets/circuits/jp-1962-0.webp",
  "./assets/circuits/jp-1962-1.webp",
  "./assets/circuits/nl-1948-0.webp",
  "./assets/circuits/nl-1948-1.webp",
  "./assets/circuits/qa-2004-0.webp",
  "./assets/circuits/sa-2021-0.webp",
  "./assets/circuits/us-2022-0.webp",
  "./help.js",
  "./assets/rfl-mark-20261210.png",
  "./trailer-player.js",
  "./assets/rfl-s4-2027-poster-1ee4a81ccc.jpg",
  "./ui-fixes.css",
  "./release-notes.js",
  "./release-notes.json",
  "./app-updates.js",
  "./profile-crop.js",
  "./profile-crop.css",
  "./manifest.webmanifest",
  "./icons/rfl-20261210-192.png",
  "./icons/rfl-20261210-512.png",
  "./icons/rfl-20261210-maskable.png",
  "./icons/rfl-20261210-apple.png",
  "./assets/rfl-discord-avatar-v2.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((key) => key.startsWith("rfl-f1-league-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Let the browser handle video byte ranges; do not put a 206 response in CacheStorage.
  // Films load only when Play is pressed, keeping startup light on mobile data.
  if (url.pathname.endsWith(".mp4")) return;

  // Keep the install manifest at its original URL and revalidate it for Chrome's
  // launcher update checks. Offline, the current app cache supplies a copy.
  const manifestUrl = new URL("./manifest.webmanifest", self.registration.scope);
  if (url.pathname === manifestUrl.pathname) {
    event.respondWith((async () => {
      try {
        return await fetch(request, { cache: "no-cache" });
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(manifestUrl.href)) || Response.error();
      }
    })());
    return;
  }

  if (url.pathname.endsWith("/release-notes.json")) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) || new Response('{"schemaVersion":1,"items":[]}', { headers: { "Content-Type": "application/json" } });
      }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put("./index.html", response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) || (await caches.match("./index.html"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        const cache = await caches.open(CACHE_NAME);
        cache.put(request, response.clone());
      }
      return response;
    } catch {
      return new Response("Offline", { status: 503, statusText: "Offline" });
    }
  })());
});
