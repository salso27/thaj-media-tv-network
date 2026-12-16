
/* =========================================================
   THAJ_MEDIA TV APP
   SERVICE WORKER VERSION 3.1
   NETWORK-FIRST APP SHELL
========================================================= */

const CACHE_NAME = "thaj-media-app-v3.1.0";

const APP_SHELL = [
    "./",
    "./index.html",
    "./style.css",
    "./app.js",
    "./manifest.json"
];


/* 1. INSTALL */

self.addEventListener("install", event => {

    event.waitUntil(
        (async () => {

            const cache = await caches.open(CACHE_NAME);

            /*
               Cache files individually.
               One missing file must not cancel installation.
            */

            await Promise.allSettled(
                APP_SHELL.map(async file => {

                    try {
                        const response = await fetch(file, {
                            cache: "reload"
                        });

                        if (response.ok && response.type === "basic") {
                            await cache.put(file, response);
                        }

                    } catch (error) {
                        console.warn(
                            "Could not cache:",
                            file,
                            error
                        );
                    }

                })
            );

        })()
    );

    self.skipWaiting();
});


/* 2. ACTIVATE */

self.addEventListener("activate", event => {

    event.waitUntil(
        (async () => {

            const cacheNames = await caches.keys();

            await Promise.all(
                cacheNames
                    .filter(name =>
                        name.startsWith("thaj-media-app-") &&
                        name !== CACHE_NAME
                    )
                    .map(name => caches.delete(name))
            );

            await self.clients.claim();

        })()
    );

});


/* 3. NETWORK-FIRST STRATEGY */

async function networkFirst(request, fallbackURL) {

    const cache = await caches.open(CACHE_NAME);

    try {

        const response = await fetch(request);

        if (
            response &&
            response.ok &&
            response.type === "basic"
        ) {

            const copy = response.clone();

            await cache.put(request, copy);

            if (fallbackURL) {
                await cache.put(fallbackURL, response.clone());
            }

        }

        return response;

    } catch (error) {

        const cached =
            await cache.match(request) ||
            (fallbackURL ? await cache.match(fallbackURL) : null);

        if (cached) return cached;

        throw error;

    }

}


/* 4. CACHE-FIRST STRATEGY */

async function cacheFirst(request) {

    const cache = await caches.open(CACHE_NAME);

    const cached = await cache.match(request);

    if (cached) return cached;

    const response = await fetch(request);

    if (
        response &&
        response.ok &&
        response.type === "basic"
    ) {
        await cache.put(request, response.clone());
    }

    return response;

}


/* 5. FETCH HANDLER */

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    /*
       Never intercept external requests.
       Supabase, YouTube, Google Drive and video streams
       must communicate directly with their providers.
    */

    if (url.origin !== self.location.origin) return;

    /*
       Do not cache partial video or range requests.
    */

    if (request.headers.has("range")) return;

    /*
       Do not cache API or authentication requests.
    */

    if (
        url.pathname.includes("/rest/") ||
        url.pathname.includes("/auth/") ||
        url.pathname.includes("/storage/")
    ) {
        return;
    }

    const fallbackURL = new URL(
        "./index.html",
        self.registration.scope
    ).href;

    /*
       Navigation requests:
       Always try Cloudflare first.
       If unavailable, use the cached app shell.
    */

    if (request.mode === "navigate") {

        event.respondWith(
            networkFirst(request, fallbackURL).catch(async () => {

                const cache = await caches.open(CACHE_NAME);

                const cached =
                    await cache.match(fallbackURL) ||
                    await cache.match(
                        new URL("./", self.registration.scope).href
                    );

                if (cached) return cached;

                return new Response(
                    "ThaJ_Media is temporarily unavailable. Please check your internet connection and reload.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain; charset=utf-8"
                        }
                    }
                );

            })
        );

        return;

    }

    /*
       HTML, CSS, JavaScript and JSON:
       Network-first to avoid serving outdated app code.
    */

    const isAppShellFile =
        /\.(html|css|js|json)$/i.test(url.pathname);

    if (isAppShellFile) {

        event.respondWith(
            networkFirst(request).catch(async () => {

                const cached = await caches.match(request);

                if (cached) return cached;

                return new Response(
                    "This app resource is temporarily unavailable.",
                    {
                        status: 503,
                        headers: {
                            "Content-Type": "text/plain; charset=utf-8"
                        }
                    }
                );

            })
        );

        return;

    }

    /*
       Images and icons:
       Cache-first for faster loading.
    */

    event.respondWith(
        cacheFirst(request).catch(() => {

            return new Response("", {
                status: 504,
                statusText: "Resource unavailable"
            });

        })
    );

});
