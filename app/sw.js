
/* =========================================================
   THAJ_MEDIA TV APP V5
   PRODUCTION SERVICE WORKER
========================================================= */

"use strict"; 

const CACHE_VERSION = "thaj-media-tv-v5.0.0";
const APP_CACHE = `${CACHE_VERSION}-shell`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;

const APP_FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json"
];

/* INSTALL */

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(APP_CACHE)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

/* ACTIVATE */

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key =>
            key.startsWith("thaj-media-tv-") &&
            key !== APP_CACHE &&
            key !== IMAGE_CACHE
          )
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

/* FETCH */

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  /* Never intercept Supabase, video providers or external websites. */
  if (url.origin !== self.location.origin) return;

  /* Navigation: network first, cached app as fallback. */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(APP_CACHE).then(cache =>
              cache.put("./index.html", copy)
            );
          }
          return response;
        })
        .catch(async () => {
          return (
            await caches.match("./index.html")
          ) || new Response(
            "ThaJ_Media is temporarily unavailable. Please reconnect to the internet.",
            {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" }
            }
          );
        })
    );
    return;
  }

  /* App shell: network first so updates reach users. */
  const isAppFile = [
    "/app.js",
    "/style.css",
    "/manifest.json"
  ].some(path => url.pathname.endsWith(path));

  if (isAppFile) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(APP_CACHE).then(cache =>
              cache.put(request, copy)
            );
          }
          return response;
        })
        .catch(async () => {
          return (
            await caches.match(request)
          ) || Response.error();
        })
    );
    return;
  }

  /* Local images: cache first. */
  if (/\.(png|jpe?g|webp|svg|ico)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async cache => {
        const cached = await cache.match(request);

        if (cached) return cached;

        try {
          const response = await fetch(request);

          if (response.ok) {
            cache.put(request, response.clone());
          }

          return response;
        } catch {
          return Response.error();
        }
      })
    );
  }
});

/* ACTIVATE NEW VERSION IMMEDIATELY */

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
