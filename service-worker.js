importScripts('./push-worker.js');
const CACHE_NAME = "rfl-f1-league-brand-20261210-launcher";
const APP_FILES = [
  "./",
  "./index.html",
  "./backend-config.js",
  "./friends.js",
  "./push.js",
  "./push-worker.js",
  "./startup.js",
  "./intro.css",
  "./help.js",
  "./assets/rfl-mark-20261210.png",
  "./trailer-player.js",
  "./assets/rfl-s4-2027-poster-05b8286fed.jpg",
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
