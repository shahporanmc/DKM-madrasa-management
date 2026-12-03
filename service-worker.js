
/* ==========================================
   DHAKAIYA SHIBIR MADRASA
   PROFESSIONAL PWA SERVICE WORKER
   Version: 1.0.0
========================================== */

const CACHE_VERSION = "madrasa-pwa-v1.0.0";

const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

// Application root (GitHub Pages compatible)
const BASE_URL = new URL("./", self.registration.scope);

const APP_SHELL = [
  BASE_URL.href,
  new URL("index.html", BASE_URL).href,
  new URL("offline.html", BASE_URL).href,
  new URL("manifest.json", BASE_URL).href,
  new URL("icons/icon-192.png", BASE_URL).href,
  new URL("icons/icon-512.png", BASE_URL).href
];

/* ==========================================
   INSTALL EVENT
========================================== */

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(APP_SHELL_CACHE);

      // Cache essential application files
      await cache.addAll(APP_SHELL);

      // Activate the new worker promptly
      await self.skipWaiting();
    })()
  );
});

/* ==========================================
   ACTIVATE EVENT
========================================== */

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();

      // Remove outdated application caches
      await Promise.all(
        cacheNames
          .filter((name) =>
            name.startsWith("madrasa-pwa-") &&
            ![
              APP_SHELL_CACHE,
              ASSET_CACHE,
              RUNTIME_CACHE
            ].includes(name)
          )
          .map((name) => caches.delete(name))
      );

      // Take control of open pages
      await self.clients.claim();
    })()
  );
});

/* ==========================================
   FETCH EVENT
========================================== */

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Only handle GET requests
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never cache cross-origin requests
  // or external API/authentication traffic.
  if (url.origin !== self.location.origin) return;

  // Ignore browser extension and unsupported requests
  if (!["http:", "https:"].includes(url.protocol)) return;

  // HTML navigation: Network first
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);

          if (response.ok) {
            const cache = await caches.open(APP_SHELL_CACHE);
            await cache.put(request, response.clone());
          }

          return response;
        } catch (error) {
          const cached = await caches.match(request);

          if (cached) return cached;

          return (
            await caches.match(
              new URL("offline.html", BASE_URL).href
            )
          );
        }
      })()
    );

    return;
  }

  // Static assets: Cache first
  if (
    /\.(?:css|js|png|jpg|jpeg|webp|svg|ico|woff2?)$/i
      .test(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(request);

        if (cached) return cached;

        try {
          const response = await fetch(request);

          if (response.ok) {
            const cache = await caches.open(ASSET_CACHE);
            await cache.put(request, response.clone());
          }

          return response;
        } catch (error) {
          return new Response(
            "Resource unavailable offline.",
            {
              status: 503,
              headers: {
                "Content-Type": "text/plain"
              }
            }
          );
        }
      })()
    );
  }
});

/* ==========================================
   MESSAGE EVENT
========================================== */

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
