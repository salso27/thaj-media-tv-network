
/* =====================================================
   THAJ_MEDIA TV APP
   SERVICE WORKER — NEW YEAR 2027 UPDATE
   ===================================================== */

const CACHE_NAME = "thaj-media-tv-v4";
const CACHE_PREFIX = "thaj-media-tv-";

const APP_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./style.css",
  "./app.js",
  "./newyear.css",
  "./newyear.js"
];

/* INSTALL */
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        for (const file of APP_FILES) {
          try {
            await cache.add(file);
          } catch (error) {
            console.warn("Cache skipped:", file, error);
          }
        }
      })
      .then(() => self.skipWaiting())
  );
});

/* ACTIVATE */
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys =>
        Promise.all(
          keys
            .filter(key =>
              key.startsWith(CACHE_PREFIX) &&
              key !== CACHE_NAME
            )
            .map(key => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* FETCH */
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname === "/favicon.ico" ||
    url.pathname.includes("/rest/") ||
    url.pathname.includes("/storage/") ||
    /\.(mp4|m3u8|webm|mp3|m4v)$/i.test(url.pathname)
  ) {
    return;
  }

  /* HTML: NETWORK FIRST */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put("./index.html", copy));
          }

          return response;
        })
        .catch(async () =>
          await caches.match("./index.html") ||
          new Response(
            "ThaJ_Media is offline. Please reconnect to the internet.",
            {
              headers: {
                "Content-Type": "text/plain"
              }
            }
          )
        )
    );

    return;
  }

  /* ASSETS: CACHE FIRST */
  event.respondWith(
    caches.match(request)
      .then(async cached => {
        if (cached) return cached;

        try {
          const response = await fetch(request);

          if (response.ok && response.type === "basic") {
            const copy = response.clone();

            caches.open(CACHE_NAME)
              .then(cache => cache.put(request, copy));
          }

          return response;

        } catch (error) {
          return new Response(
            "Content unavailable offline.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain"
              }
            }
          );
        }
      })
  );
});
