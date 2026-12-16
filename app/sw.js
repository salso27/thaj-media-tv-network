
/* =====================================================
   THAJ_MEDIA TV
   SERVICE WORKER
   VERSION 1.0.0
===================================================== */

const CACHE_NAME = "thaj-media-app-v1.0.0";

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
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(APP_FILES);
        })
    );

    self.skipWaiting();

});


/* ACTIVATE */

self.addEventListener("activate", event => {

    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key => key.startsWith("thaj-media-app-"))
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            );
        })
    );

    self.clients.claim();

});


/* FETCH */

self.addEventListener("fetch", event => {

    const request = event.request;
    const url = new URL(request.url);

    // Only handle GET requests.
    if (request.method !== "GET") return;

    // Never cache Supabase requests.
    if (url.hostname.includes("supabase.co")) return;

    // Never cache external video/movie files.
    if (
        url.hostname.includes("googlevideo.com") ||
        url.hostname.includes("drive.google.com") ||
        url.hostname.includes("youtube.com") ||
        url.hostname.includes("youtu.be")
    ) return;

    // Only handle same-origin app resources.
    if (url.origin !== self.location.origin) return;

    // Network-first for navigation requests.
    if (request.mode === "navigate") {

        event.respondWith(
            fetch(request)
                .then(response => {

                    if (response.ok) {
                        const copy = response.clone();

                        caches.open(CACHE_NAME).then(cache => {
                            cache.put("./index.html", copy);
                        });
                    }

                    return response;

                })
                .catch(async () => {

                    return (
                        await caches.match(request)
                    ) || (
                        await caches.match("./index.html")
                    );

                })
        );

        return;
    }

    // Cache-first for app shell assets.
    event.respondWith(
        caches.match(request).then(cached => {

            if (cached) return cached;

            return fetch(request).then(response => {

                if (
                    response.ok &&
                    response.type === "basic"
                ) {

                    const copy = response.clone();

                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(request, copy);
                    });

                }

                return response;

            });

        })
    );

});
