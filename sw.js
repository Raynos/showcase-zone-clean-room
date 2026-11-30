/* Cratefall moved to https://showcase.wildshard.io/zone/showcase/. This worker replaces the game's offline worker
 * for anyone who played it here: it drops the game's caches, unregisters itself and reloads each open page, which
 * then loads the redirect in index.html. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
  })());
});
