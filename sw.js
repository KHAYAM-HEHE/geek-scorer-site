// Offline copy of the app. Always prefers the network, so a new release is used
// at once; the saved copy is only a fallback when there is no connection.
const CACHE = 'geekscorer-v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
    // Files the page loaded before this worker was in charge.
    const pages = await self.clients.matchAll({ type: 'window' });
    for (const page of pages) page.postMessage('na-warm');
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Only this site's own files: never the game server or ads.
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;
  const key = request.mode === 'navigate' && url.pathname === '/' ? '/' : request;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.status === 200) event.waitUntil(cache.put(key, response.clone()));
      return response;
    } catch (error) {
      const saved = await cache.match(key, { ignoreSearch: true });
      if (saved) return saved;
      throw error;
    }
  })());
});
