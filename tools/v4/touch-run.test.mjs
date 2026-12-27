import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { command, gameHandler } from './touch-run.mjs';

const parse = (s, pairs = true) => command(s.split(' '), pairs);
test('point-space gestures, holds and deliberate repetitions', () => {
  assert.equal(parse('shot').scale, 1);
  assert.equal(parse('detail').scale, 2);
  assert.deepEqual(parse('tap 14 706').paths[0], [14, 706, 14, 706, 0, 65, 0]);
  assert.deepEqual(parse('repeat 2 90 pair drag 90 600 90 520 120 600 40 + press 350 640 500'), {
    count: 2, gap: 90, scale: 1, paths: [[90, 600, 90, 520, 120, 600, 40], [350, 640, 350, 640, 0, 500, 0]],
  });
  assert.equal(parse('swipe 200 350 310 350 165').paths[0][4], 165);
});

test('deny phone edges, malformed and unbounded commands before executing either finger', () => {
  for (const line of ['shot extra', 'tap 13 10', 'tap 20 707', 'press 389 555 100', 'tap 100 NaN',
    'tap 90 6.5', 'tap 90 -5', 'press 40 90 0', 'swipe 90 400 90 400 120', 'open http://example.org',
    'pair tap 80 90 + press 0 0 50', 'pair tap 80 90 + tap 80 90 + tap 30 60',
    'repeat 9 500 tap 50 50', 'repeat 8 1000 press 50 50 2000', 'repeat 2 200 shot',
    'drag 80 90 80 4 50', 'swipe 30 45 90 400 50 1', 'press 200 450 7000', 'rotate', 'home'])
    assert.throws(() => parse(line), line);
  assert.throws(() => parse('pair tap 100 100 + tap 200 200', false));
  assert.throws(() => command({}));
});

test('no server needed to check unmodified entry and worker, host and input isolation', async () => {
  const host = '127.0.0.1:6552', origin = 'http://' + host, path = '/showcase-zone-clean-room/';
  const html = '<body>production</body>', bytes = Buffer.from('unchanged');
  assert.throws(() => gameHandler({ source: { command: 'drive' }, assets: new Map() }));
  assert.throws(() => gameHandler({ source: { command: 'smoke' } }));
  let loads = 0;
  const handler = gameHandler({
    source: { base: origin + path, origin, command: 'smoke' }, html, build: { entry: 'game.js' },
    assets: new Map([['game.js', bytes]]), hashes: new Map([['game.js', '8012ff51a005']]),
    sw: { type: 'text/javascript', bytes }, packs: [],
  }, () => { loads++; });
  function request(url, method = 'GET', headers = {}) {
    const req = { url, method, headers: { host, 'user-agent': 'iPhone Safari', referer: origin + path, ...headers } };
    const res = new EventEmitter();
    return new Promise(resolve => {
      res.writeHead = status => { res.statusCode = status; return res; };
      res.end = data => { res.emit('finish'); resolve([res.statusCode, data]); };
      handler(req, res);
    });
  }
  for (const item of [['/ios-report', 'POST'], [path + '?dev'], [path, 'GET', { host: 'localhost:6552' }],
    [path, 'GET', { origin: 'https://wrong.test' }], [path, 'GET', { 'sec-fetch-site': 'cross-site' }],
    [path, 'GET', { 'sec-fetch-site': 'same-site' }], ['//example.com/'], ['/control'], [path, 'POST']])
    assert.equal((await request(...item))[0], 403);
  assert.deepEqual(await request(path), [200, html]);
  assert.deepEqual(await request(path + 'sw.js'), [200, bytes]);
  await request(path + 'game.js', 'GET', { referer: 'http://localhost:6552/' });
  assert.equal(loads, 0);
  assert.deepEqual(await request(path + 'game.js'), [200, bytes]);
  assert.equal(loads, 1);
});
