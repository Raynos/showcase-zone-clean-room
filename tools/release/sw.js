/* CRATEFALL service worker. Built by tools/release/pwa.ts, which replaces the two values below.
 *
 * One cache per deploy, filled completely before the deploy is used: install fetches every file in
 * FILES (copying any whose content hash matches a file the previous deploy already cached) and
 * fails as a whole if one file fails, so no launch ever starts on half of a deploy.
 *
 * Every page stays on the deploy it was launched from. A new worker takes over as soon as its
 * cache is complete, but a page that was already open keeps being served from its own deploy's
 * cache (kept while that page is open), so a lazily loaded chunk or model never comes from a
 * different deploy. The next launch, or a tap on the page's update notice (src/core/sw.ts), starts
 * the new deploy. Files outside FILES (the 512 surface arrays on desktop tiers, the WebP stand-in
 * tiles) join the page's deploy cache the first time they load.
 */
const VERSION = '__VERSION__';
/** [path relative to this worker, content hash] */
const FILES = __FILES__;
const PREFIX = 'cratefall-';
const CACHE = PREFIX + VERSION;
/** which deploy each open page was launched from, kept across worker restarts */
const CLIENTS = 'cratefall:clients';
const INDEX = '__index__';
const BASE = new URL('./', self.location.href).href;

/**
 * A response that was redirected (showcase.wildshard.io answers index.html with a 307 to the
 * directory) must never be handed to a page load: the browser refuses it and shows ERR_FAILED on
 * every launch after the first. Store and serve a plain copy instead.
 */
async function plain(res) {
  if (!res.redirected) return res;
  return new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // what earlier deploys hold, by content hash, so unchanged files are not downloaded again
    const old = new Map();
    for (const k of await caches.keys()) {
      if (!k.startsWith(PREFIX) || k === CACHE) continue;
      const c = await caches.open(k), ix = await c.match(INDEX);
      if (!ix) continue;
      for (const [p, h] of await ix.json()) old.set(p + '#' + h, c);
    }
    let i = 0;
    const next = async () => {
      while (i < FILES.length) {
        const [p, h] = FILES[i++], url = BASE + p;
        const prev = old.get(p + '#' + h);
        const hit = prev && await prev.match(url);
        if (hit) { await cache.put(url, hit); continue; }
        // no-cache: revalidate, so a copy in the HTTP cache from the previous deploy is never reused
        const res = await fetch(url, { cache: 'no-cache' });
        if (res.status !== 200) throw new Error(`precache ${p}: ${res.status}`);
        // A rolling deploy or an HTML fallback can return 200 with another build's bytes.
        // Never label them with this manifest's hash and reuse them in future installs.
        const digest = await crypto.subtle.digest('SHA-1', await res.clone().arrayBuffer());
        const hash = Array.from(new Uint8Array(digest, 0, 6), b => b.toString(16).padStart(2, '0')).join('');
        if (hash !== h) throw new Error(`precache ${p}: content changed`);
        await cache.put(url, await plain(res));
      }
    };
    await Promise.all(Array.from({ length: 6 }, next));
    // written last: a cache without its index is an unfinished install and is never served
    await cache.put(INDEX, new Response(JSON.stringify(FILES), { headers: { 'Content-Type': 'application/json' } }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // A first visit came from the network, so it never went through our navigation handler.
    // Pin it before claim(). Legacy workers also left those first tabs unassigned.
    const keys = (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE);
    let previous;
    for (const key of keys) {
      if (await (await caches.open(key)).match(INDEX)) previous = key;
    }
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const live = new Set(clients.filter(c => c.url.startsWith(BASE)).map(c => c.id));
    const pages = await clientDeploys();
    for (const id of pages.keys()) if (!live.has(id)) pages.delete(id);
    for (const id of live) {
      if (!pages.has(id)) pages.set(id, previous ?? CACHE);
    }
    await saveClients();
    await self.clients.claim();
    // Keep the previous complete deploy and any older ones with live tabs.
    const keep = new Set([previous, ...pages.values()]);
    for (const key of keys) if (!keep.has(key)) await caches.delete(key);
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'version') event.source?.postMessage({ version: VERSION });
});

// ---- which deploy serves which page
let clientMap;
function clientDeploys() {
  // Concurrent fetches after a worker restart must share the same map.
  return clientMap ??= (async () => {
    try {
      const r = await (await caches.open(CLIENTS)).match(BASE + '__clients__');
      return new Map(r ? await r.json() : []);
    } catch { return new Map(); }
  })();
}
async function saveClients() {
  try {
    const cache = await caches.open(CLIENTS);
    const pages = await clientDeploys();
    await cache.put(BASE + '__clients__', new Response(JSON.stringify([...pages])));
  } catch { /* best effort */ }
}
/**
 * The one cache to look in for a request from this page: its own deploy's. Never another deploy's:
 * the textures and models keep their paths across deploys, so a miss answered from an older cache
 * mixes two builds in one page ("not the layer set this build expects").
 */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(BASE)) return;
  // every page in scope is the one game page, whatever its query (?dev, ?q=...): a launch gets the newest deploy
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const cache = await caches.open(CACHE);
        const hit = (await cache.match(INDEX)) && ((await cache.match(BASE + 'index.html')) ?? (await cache.match(BASE)));
        if (hit) {
          if (event.resultingClientId) { (await clientDeploys()).set(event.resultingClientId, CACHE); await saveClients(); }
          return await plain(hit);
        }
      } catch { /* a broken cache never blocks the launch: load from the network */ }
      return fetch(req);
    })());
    return;
  }
  event.respondWith((async () => {
    const name = (await clientDeploys()).get(event.clientId) ?? CACHE;
    const hit = await caches.match(req, { cacheName: name, ignoreVary: true });
    if (hit) return hit;
    // Stable URLs on the server now name a different deploy. Let an old tab use its
    // offline fallback for an uncached optional pack instead of mixing versions.
    if (name !== CACHE) return new Response(null, { status: 503 });
    const res = await fetch(req);
    // late files join the page's deploy cache; partial responses and errors never do
    if (res.status === 200 && !req.headers.has('range') && await caches.has(name)) {
      try { await (await caches.open(name)).put(req, res.clone()); } catch { /* quota: serve it anyway */ }
    }
    return res;
  })());
});
