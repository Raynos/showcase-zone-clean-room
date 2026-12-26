// node --test tools/v4/offline.test.mjs
// Run the release worker itself against persistent cache storage and replaceable clients.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../release/sw.js', import.meta.url), 'utf8');
const base = 'https://example.test/yard/';
const url = input => new URL(input.url ?? input, base).href;
const assets = v => ({ 'index.html': 'page-' + v, 'models/rook.glb': 'hero-' + v, 'shared.js': 'shared' });

function browser() {
  const store = new Map(), tabs = new Set(), requests = [];
  const caches = {
    keys: async () => [...store.keys()],
    has: async key => store.has(key),
    delete: async key => store.delete(key),
    match: async (req, opts) => store.get(opts.cacheName)?.match(req),
    async open(key) {
      if (!store.has(key)) {
        const files = new Map();
        store.set(key, {
          match: async req => files.get(url(req))?.clone(),
          put: async (req, res) => files.set(url(req), res.clone()),
        });
      }
      return store.get(key);
    },
  };
  function worker(version, network = assets(version)) {
    const handlers = {};
    const manifest = Object.entries(assets(version)).map(([p, bytes]) =>
      [p, createHash('sha1').update(bytes).digest('hex').slice(0, 12)]);
    const self = {
      location: { href: base + 'sw.js' },
      clients: { matchAll: async () => [...tabs].map(id => ({ id, url: base })), claim() {} },
      addEventListener(type, handler) { handlers[type] = handler; },
      skipWaiting() {},
    };
    async function fetch(req) {
      const p = url(req).slice(base.length);
      requests.push(p);
      if (!network) throw Error('offline');
      return p in network ? new Response(network[p]) : new Response(null, { status: 404 });
    }
    runInNewContext(source.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(manifest)),
      { self, caches, fetch, Response, URL, crypto });
    function fire(type, args = {}) {
      let work;
      handlers[type]({ ...args, waitUntil(p) { work = p; }, respondWith(p) { work = p; } });
      assert.ok(work, type);
      return work;
    }
    return {
      async deploy() { await fire('install'); await fire('activate'); },
      async navigate(id) {
        tabs.add(id);
        return (await fire('fetch', { resultingClientId: id, request: { method: 'GET', url: base + '?boost', mode: 'navigate' } })).text();
      },
      get: (clientId, path) => fire('fetch', { clientId, request: new Request(base + path) }),
    };
  }
  return { worker, caches, tabs, requests };
}

test('network first visit and previously controlled tabs keep their deploy through two updates and a worker restart', async () => {
  const { worker, tabs, caches, requests } = browser();
  tabs.add('first');
  await worker('a').deploy();
  assert.deepEqual(requests.sort(), Object.keys(assets('a')).sort());
  // An older worker did not record first visits. Simulate its missing client map.
  await caches.delete('cratefall:clients');
  requests.length = 0;
  const b = worker('b');
  await b.deploy();
  assert.deepEqual(requests.sort(), ['index.html', 'models/rook.glb']);
  assert.equal(await b.navigate('second'), 'page-b');
  await worker('c').deploy();
  const offline = worker('c', null);
  assert.equal(await offline.navigate('third'), 'page-c');
  for (const [id, v] of [['first', 'a'], ['second', 'b'], ['third', 'c']]) {
    assert.equal(await (await offline.get(id, 'models/rook.glb')).text(), 'hero-' + v);
  }
  tabs.delete('first');
  await worker('d').deploy();
  assert.equal(await caches.has('cratefall-a'), false);
  assert.equal(await caches.has('cratefall-b'), true);
});

test('a missing file or a 200 response from another deploy cannot publish an install', async () => {
  const { worker, caches } = browser();
  await worker('a').deploy();
  for (const [body, error] of [[{}, /404/], [assets('a'), /content changed/]]) {
    await assert.rejects(worker('b', body).deploy(), error);
    assert.equal(await (await caches.open('cratefall-b')).match('__index__'), undefined);
    assert.equal(await worker('a', null).navigate('still-open'), 'page-a');
  }
  await worker('b').deploy();
  assert.equal(await worker('b', null).navigate('new'), 'page-b');
});

test('optional audio is lazy, misses are retryable and an old tab never caches new recordings', async () => {
  const { worker, tabs, requests } = browser();
  tabs.add('first');
  const audio = ['score/town.mp3', 'voice/line.mp3'];
  const online = assets('a'), a = worker('a', online);
  await a.deploy();
  assert.ok(!requests.some(p => audio.includes(p)));
  for (const p of audio) {
    assert.equal((await a.get('first', p)).status, 404);
    await assert.rejects(worker('a', null).get('first', p), /offline/);
    online[p] = 'old';
    assert.equal(await (await a.get('first', p)).text(), 'old');
    assert.equal(await (await worker('a', null).get('first', p)).text(), 'old');
  }
  const b = worker('b', { ...assets('b'), 'score/town.mp3': 'new', 'score/night.mp3': 'new' });
  await b.deploy();
  assert.equal(await (await b.get('first', audio[0])).text(), 'old');
  assert.equal((await b.get('first', 'score/night.mp3')).status, 503);
  assert.equal(await b.navigate('new'), 'page-b');
  assert.equal(await (await b.get('new', audio[0])).text(), 'new');
});
