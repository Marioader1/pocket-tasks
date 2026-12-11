/*
 * Pocket Tasks service worker: makes the app load instantly and work offline.
 *
 * Every file of the build is cached on install. Requests are answered from
 * that cache first, so the app never depends on the network after the first
 * visit. A new build has a new VERSION; the browser installs it in the
 * background and the next visit uses it. Old caches are then removed.
 *
 * The build fills in the version and the file list (see vite.config.ts).
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const CACHE = `pocket-tasks-${VERSION}`;
const SHELL = new URL('./', self.location).href;
// Cached files belong to one build, so match on URL alone. Without ignoreVary a
// server's Vary header (for example Vary: Origin) can make every lookup miss offline.
const MATCH = { ignoreVary: true };

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((path) => new Request(path, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.startsWith('pocket-tasks-') && key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Any page load inside the app gets the cached app shell.
    event.respondWith(
      caches.open(CACHE).then((cache) => cache.match(SHELL, MATCH).then((cached) => cached || fetch(request))),
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(request, MATCH).then((cached) => cached || fetch(request))),
  );
});
