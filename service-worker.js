/* DKM Madrasa App Service Worker
   Safe, app-scoped cache management. Does not clear other apps' caches.
*/
const CACHE_PREFIX = 'dkm-madrasa-shell-';
const CACHE_NAME = `${CACHE_PREFIX}v2`;

const APP_SHELL = [
  new URL('./', self.registration.scope).href,
  new URL('index.html', self.registration.scope).href,
  new URL('manifest.json', self.registration.scope).href,
  new URL('icons/icon-192.png', self.registration.scope).href,
  new URL('icons/icon-512.png', self.registration.scope).href
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    // Delete only older caches created by this DKM service worker.
    await Promise.all(
      cacheNames
        .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
        .map(name => caches.delete(name))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestURL = new URL(request.url);
  // Never intercept requests to Firebase, Google Fonts, or other origins.
  if (requestURL.origin !== self.location.origin) return;

  // Navigation: always try the live page first, then use the cached app shell offline.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') {
          await cache.put(new URL('index.html', self.registration.scope).href, response.clone());
        }
        return response;
      } catch (error) {
        return (await cache.match(new URL('index.html', self.registration.scope).href))
          || (await cache.match(new URL('./', self.registration.scope).href))
          || Response.error();
      }
    })());
    return;
  }

  // Cache only static same-origin assets. Do not cache API/auth or live data requests.
  const isStaticAsset =
    /\.(?:css|js|mjs|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|otf)$/i.test(requestURL.pathname) ||
    requestURL.pathname.endsWith('/manifest.json');

  if (!isStaticAsset) return;
  if (/\/(?:api|auth|firebase)(?:\/|$)/i.test(requestURL.pathname)) return;

  // Network-first keeps deployed updates fresh; cached copy is used when offline.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return (await cache.match(request)) || Response.error();
    }
  })());
});
