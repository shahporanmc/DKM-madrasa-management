/* =====================================================
   DKM MADRASA MANAGEMENT
   PREMIUM PROGRESSIVE WEB APP SERVICE WORKER
   Version: 2.0.0
   Compatible with GitHub Pages
===================================================== */

"use strict";

/* -------------------------------
   1. APP CONFIGURATION
-------------------------------- */

const CACHE_VERSION = "dkm-premium-v2.0.0";

const CACHE_NAMES = {
    shell: `${CACHE_VERSION}-shell`,
    assets: `${CACHE_VERSION}-assets`
};

const BASE_URL = new URL("./", self.registration.scope);

const APP_FILES = [
    BASE_URL.href,
    new URL("index.html", BASE_URL).href,
    new URL("manifest.json", BASE_URL).href,
    new URL("logo_192.png", BASE_URL).href,
    new URL("logo_512.png", BASE_URL).href
];

const OFFLINE_PAGE = new URL("offline.html", BASE_URL).href;


/* -------------------------------
   2. HELPER FUNCTIONS
-------------------------------- */

async function cacheSafe(cache, url) {
    try {
        const response = await fetch(url, {
            cache: "reload"
        });

        if (response.ok && response.type === "basic") {
            await cache.put(url, response);
        }
    } catch (error) {
        console.warn("[DKM PWA] File not cached:", url);
    }
}

function isSafeToCache(request, url) {
    if (request.method !== "GET") return false;

    if (url.origin !== self.location.origin) return false;

    if (request.headers.has("authorization")) return false;

    if (
        url.pathname.includes("/api/") ||
        url.pathname.includes("firebase") ||
        url.pathname.includes("googleapis") ||
        url.pathname.includes("identitytoolkit")
    ) {
        return false;
    }

    return true;
}


/* -------------------------------
   3. INSTALL EVENT
-------------------------------- */

self.addEventListener("install", event => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAMES.shell);

            // Cache available application files safely.
            await Promise.all(
                APP_FILES.map(url => cacheSafe(cache, url))
            );

            // Offline page is optional.
            await cacheSafe(cache, OFFLINE_PAGE);

            // Activate updated worker promptly.
            await self.skipWaiting();

            console.log("[DKM PWA] Premium installation ready.");
        })()
    );
});


/* -------------------------------
   4. ACTIVATE EVENT
-------------------------------- */

self.addEventListener("activate", event => {
    event.waitUntil(
        (async () => {
            const cacheNames = await caches.keys();

            await Promise.all(
                cacheNames
                    .filter(name =>
                        name.startsWith("dkm-premium-") &&
                        !Object.values(CACHE_NAMES).includes(name)
                    )
                    .map(name => caches.delete(name))
            );

            await self.clients.claim();

            console.log("[DKM PWA] Application activated.");
        })()
    );
});


/* -------------------------------
   5. NAVIGATION STRATEGY
   Network First + Offline Fallback
-------------------------------- */

self.addEventListener("fetch", event => {
    const request = event.request;

    if (!isSafeToCache(request, new URL(request.url))) {
        return;
    }

    const url = new URL(request.url);

    // HTML page navigation.
    if (request.mode === "navigate") {
        event.respondWith(
            (async () => {
                try {
                    const response = await fetch(request);

                    if (response.ok && response.type === "basic") {
                        const cache = await caches.open(CACHE_NAMES.shell);

                        await cache.put(request, response.clone());
                    }

                    return response;

                } catch (error) {
                    const cachedPage = await caches.match(request);

                    if (cachedPage) return cachedPage;

                    const homePage = await caches.match(
                        new URL("index.html", BASE_URL).href
                    );

                    if (homePage) return homePage;

                    const offlinePage = await caches.match(OFFLINE_PAGE);

                    if (offlinePage) return offlinePage;

                    return new Response(
                        "DKM Madrasa is currently offline.",
                        {
                            status: 503,
                            headers: {
                                "Content-Type": "text/plain; charset=utf-8"
                            }
                        }
                    );
                }
            })()
        );

        return;
    }


    /* -------------------------------
       6. STATIC ASSET STRATEGY
       Cache First + Network Update
    -------------------------------- */

    if (
        ["style", "script", "image", "font"].includes(request.destination)
    ) {
        event.respondWith(
            (async () => {
                const cached = await caches.match(request);

                if (cached) {
                    // Refresh cache in the background.
                    event.waitUntil(
                        (async () => {
                            try {
                                const fresh = await fetch(request);

                                if (fresh.ok && fresh.type === "basic") {
                                    const cache = await caches.open(
                                        CACHE_NAMES.assets
                                    );

                                    await cache.put(request, fresh);
                                }
                            } catch (error) {
                                // Keep existing cached asset.
                            }
                        })()
                    );

                    return cached;
                }

                try {
                    const response = await fetch(request);

                    if (response.ok && response.type === "basic") {
                        const cache = await caches.open(CACHE_NAMES.assets);

                        await cache.put(request, response.clone());
                    }

                    return response;

                } catch (error) {
                    return new Response(
                        "DKM resource unavailable offline.",
                        {
                            status: 503,
                            headers: {
                                "Content-Type": "text/plain; charset=utf-8"
                            }
                        }
                    );
                }
            })()
        );
    }
});


/* -------------------------------
   7. UPDATE MESSAGE HANDLER
-------------------------------- */

self.addEventListener("message", event => {
    if (event.data?.type === "SKIP_WAITING") {
        self.skipWaiting();
    }

    if (event.data?.type === "CLEAR_DKM_CACHE") {
        event.waitUntil(
            caches.keys().then(names =>
                Promise.all(
                    names
                        .filter(name => name.startsWith("dkm-premium-"))
                        .map(name => caches.delete(name))
                )
            )
        );
    }
});


/* -------------------------------
   8. SERVICE WORKER READY
-------------------------------- */

console.log(
    "[DKM PWA] Premium Service Worker loaded successfully."
);
