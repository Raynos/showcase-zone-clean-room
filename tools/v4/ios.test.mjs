// node --import tsx --test tools/v4/ios.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Readable } from 'node:stream';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import { Input } from '../../src/core/input.ts';
import { formFor, pickLayout } from '../../src/ui/layout.ts';
import { diagnosticWorker, driveRows, isolatedTarget, packageInfo, previewHandler, selectDevice, target } from './ios.mjs';
import { buildEvidence, durationEvidence, lowerButtonEvidence, recoveryEvidence, shareEvidence } from './ios-evidence.mjs';
import { observe, nativeEvidence, readings } from './ios-probe.mjs';
import { activeProcess, lapEvidence, parseFootprint } from './ios-laps.mjs';
import { exerciseThumbs } from './ios-webkit.mjs';

// Use the game's actual HUD handlers. CSS and pixel geometry need a browser.
const styles = registerHooks({ load(url, context, next) {
  return url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context);
} });
const { Hud } = await import('../../src/ui/hud.ts');
styles.deregister();

test('production package rejects mixed HTML and portrait lock', () => {
  const digest = text => createHash('sha1').update(text).digest('hex').slice(0, 12);
  const html = '<meta name="apple-mobile-web-app-capable" content="yes">viewport-fit=cover<script src="./assets/index-test.js"></script>';
  const files = JSON.stringify([['index.html', digest(html)], ['assets/index-test.js', 'test'], ['icon.png', 'test']]);
  const worker = 'const VERSION = "' + digest(files) + '"; const FILES = ' + files + ';';
  const manifest = { icons: [{ sizes: '512x512', src: 'icon.png' }], start_url: './', scope: './', display: 'fullscreen', orientation: 'any' };
  assert.throws(() => packageInfo(html + 'changed', worker, manifest));
  assert.throws(() => packageInfo(html, worker, { ...manifest, orientation: 'portrait' }));
  assert.equal(packageInfo(html, worker, manifest).start, 'http://localhost:5863/showcase-zone-clean-room/');
  const audio = [['score/town.mp3', 'music'], ['voice/a.mp3', 'dialogue']];
  const updated = worker.replace(digest(files), digest(files + audio.flat().join('')));
  const base = target('candidate').base;
  const result = packageInfo(html, updated, manifest, base, audio);
  assert.equal(result.start, 'http://localhost:5865/showcase-zone-clean-room/');
  assert.equal(result.hashes.get('voice/a.mp3'), digest('dialogue'));
  assert.throws(() => packageInfo(html, updated, manifest, base, audio.slice(1)));
  assert.throws(() => packageInfo(html, updated, manifest, base, audio.toReversed()));
  assert.throws(() => packageInfo(html, updated, manifest, base, [audio[0], ['voice/a.mp3', 'changed']]));
});

test('candidate and baseline have distinct fixed origins', () => {
  assert.equal(target().url, 'http://localhost:5863/showcase-zone-clean-room/?q=medium');
  assert.equal(target('candidate').url, 'http://localhost:5865/showcase-zone-clean-room/?q=medium');
  assert.notEqual(target().origin, target('candidate').origin);
  assert.throws(() => target('http://localhost:5864'));
  assert.equal(isolatedTarget('install', '6543').origin, 'http://localhost:6543');
  for (const port of ['5865', '6501/path', '65536', 'foo']) assert.throws(() => isolatedTarget('drive', port));
});

test('diagnostic precache hashes the actual HTML and optional packs without changing worker logic', () => {
  const html = '<body>probe</body>';
  const original = 'const VERSION = "aaaaaaaaaaaa";\nconst FILES = [["index.html","old"],["game.js","js"]];\nverify();';
  const { workerVersion, bytes } = diagnosticWorker(original, html, [['voice/a', 'sound']]);
  const hash = createHash('sha1').update(html).digest('hex').slice(0, 12);
  const files = JSON.stringify([['index.html', hash], ['game.js', 'js']]);
  const expected = createHash('sha1').update(files).update('voice/a').update('sound').digest('hex').slice(0, 12);
  assert.equal(workerVersion, expected);
  assert.equal(bytes.toString(), original.replace('aaaaaaaaaaaa', expected).replace('old', hash));
  const build = { version: 'aaaaaaaaaaaa', workerVersion, entry: 'game.js' };
  const row = { seq: 1, page: 'one', build: build.version, entry: build.entry, workerVersion, worker: true };
  assert.deepEqual(buildEvidence([row], build), []);
  assert.ok(buildEvidence([{ ...row, workerVersion: build.version }], build).length);
});

test('lower portrait actions must reach the HUD and release before and after rotation and resume', () => {
  const base = { mode: 'installed', playing: true, form: 'portrait', pending: [], heldActions: [] };
  const rows = [];
  for (const resume of [0, 1]) {
    if (resume) rows.push({ ...base, resume: 0, seq: rows.length, form: 'landscape' });
    for (const id of ['dodge', 'skill1']) {
      rows.push({ ...base, resume, seq: rows.length, frames: 10, event: 'action-end', heldActions: [id],
        detail: { target: id, end: 'pointerup' }, targets: [{ id, hit: true }] });
      rows.push({ ...base, resume, seq: rows.length, frames: 20, event: 'sample' });
    }
  }
  assert.deepEqual(lowerButtonEvidence(rows), []);
  assert.ok(lowerButtonEvidence(rows.slice(0, -1)).length);
  for (const change of [{ heldActions: [] }, { targets: [{ id: 'dodge', hit: true, unsafe: true }] },
    { detail: { target: 'dodge', end: 'pointercancel' } }])
    assert.ok(lowerButtonEvidence([{ ...rows[0], ...change }, ...rows.slice(1)]).length);
});

test('Share attributes only one trusted opaque event immediately after the native tap', () => {
  const ready = { event: 'title', wallMs: 0, mode: 'safari', page: 'p', errors: [] };
  const error = { ...ready, event: 'error', wallMs: 1400, errors: ['Script error.'],
    detail: { trusted: true, file: '', line: 0, column: 0, stack: null, hasError: false } };
  const sample = { ...error, event: 'sample', wallMs: 3100 };
  const run = (...middle) => shareEvidence([ready, ...middle, sample], 1000, false);
  assert.equal(run(error).opaqueDelayMs, 400);
  assert.deepEqual(run(error).gaps, []);
  for (const change of [{ wallMs: 890 }, { wallMs: 2500 }, { playing: true }, { hidden: true },
    { detail: { ...error.detail, file: 'game.js' } }, { detail: { ...error.detail, trusted: false } },
    { errors: ['webglcontextlost'] }]) assert.ok(run({ ...error, ...change }).gaps.length);
  assert.ok(run(error, error).gaps.length);
  assert.ok(run().gaps.length);
});

test('recovery requires one deliberate loss, one same-build reload and retained progress', () => {
  const build = { version: 'v', entry: 'a.js' };
  const base = { mode: 'installed', installed: true, build: 'v', worker: true, workerVersion: 'v',
    entry: 'a.js', world: 'map', saveVersion: 3, level: 1, playTime: 12, errors: [] };
  const loss = { ...base, page: 'one', event: 'error', errors: ['webglcontextlost'], seq: 1,
    wallMs: 100, playing: true, navigation: 'navigate', detail: { trusted: true } };
  const restored = { ...loss, event: 'restored', seq: 2 };
  const title = { ...base, page: 'two', event: 'title', seq: 1, savedAt: 101, wallMs: 108, navigation: 'reload' };
  const sample = { ...title, seq: 2, event: 'sample', playing: true, frames: 50, draws: 300 };
  const later = { ...sample, seq: 3, frames: 100, playTime: 13 };
  const run = rows => [...buildEvidence(rows, build), ...recoveryEvidence(rows, 'one')];
  assert.deepEqual(run([loss, restored, title, sample, later]), []);
  for (const change of [{ savedAt: 99 }, { savedAt: 109 }, { playTime: 0 }, { level: 2 }, { workerVersion: 'old' },
    { build: 'old' }, { entry: 'b.js' }, { world: 'other' }, { navigation: 'navigate' }])
    assert.ok(run([loss, restored, { ...title, ...change }, sample, later]).length);
  assert.ok(run([loss, title, sample, later]).length);
  assert.ok(run([loss, restored, title, sample, later, { ...sample, page: 'third' }]).length);
  assert.ok(run([loss, restored, title, sample]).length);
  for (const change of [{ frames: 50 }, { playTime: 12 }, { draws: 0 }])
    assert.ok(run([loss, restored, title, sample, { ...later, ...change }]).length);
  assert.ok(run([loss, { ...restored, errors: [...loss.errors, 'another fault'] }, title, sample, later]).length);
});

test('duration gate requires complete foreground time, repeated releases and uninterrupted sampling in both modes', () => {
  const rows = [];
  for (const mode of ['safari', 'installed']) {
    let seq = 0;
    for (let i = 0; i < 60; i++) {
      const landscape = Math.floor(i / 10) % 2, form = landscape ? 'landscape' : 'portrait';
      const pair = [1, 2].map(id => ({ id, target: 'attack', at: i * 30000 }));
      const row = { mode, seq: ++seq, event: 'two-touch', form, layout: form, angle: landscape * 90,
        pairs: { [form]: pair }, pending: [1, 2], heldActions: [], playing: true, audioReady: true,
        draws: 42, quality: {}, elapsedMs: i * 30000, frames: i * 1800, over100: 0, drops: [] };
      rows.push(row);
      for (let j = 1; j <= 15; j++) rows.push({ ...row, seq: ++seq, event: 'sample', pending: [],
        pairs: { [form]: pair.map(p => ({ ...p, end: 'pointerup' })) },
        elapsedMs: row.elapsedMs + j * 2000, frames: row.frames + j * 120 });
    }
  }
  assert.deepEqual(durationEvidence(rows), []);
  assert.ok(durationEvidence(rows.slice(0, -1)).includes('installed short foreground duration'));
  for (const change of [{ drops: [{}] }, { over100: 1 }, { frames: 0 }, { seq: 0 }])
    assert.ok(durationEvidence([...rows.slice(0, -1), { ...rows.at(-1), ...change }]).length);
  const changed = rows.slice();
  changed[16] = { ...changed[16], pending: [1] };
  assert.ok(durationEvidence(changed).includes('safari missing or unreleased action at tap 2'));
  assert.ok(durationEvidence(rows.filter(r => r.mode === 'installed')).length);
});

test('process sampling rejects ambiguous, replaced and missing WebContent processes', () => {
  const before = [{ pid: '1', cpu: 0 }, { pid: '2', cpu: 3 }];
  assert.equal(activeProcess(before, [{ pid: '1', cpu: 1 }, before[1]]), '1');
  for (const after of [before, [before[1]], [{ pid: '3', cpu: 3 }, before[1]],
    [{ pid: '1', cpu: 1 }, { pid: '2', cpu: 4 }]]) assert.throws(() => activeProcess(before, after));
  assert.deepEqual(parseFootprint('phys_footprint: 2345 B\nphys_footprint_peak: 5678 B'),
    { processBytes: 2345, processPeakBytes: 5678 });
  assert.throws(() => parseFootprint('RSS 15773'));
});

test('equal laps require real returns and stable processes, leaving page-only memory unknown', () => {
  const rows = ['safari','installed'].map(mode => ({ mode, page: mode, errors: [] }));
  const records = [];
  for (const row of rows) for (const lap of [1, 2, 3]) {
    for (const name of ['town', 'west', 'titan', 'return']) {
      const titan = name === 'titan';
      records.push({ ...row, lap, name, x: name === 'west' ? -96 : -30, z: name === 'west' ? 10 : 6,
        interior: titan ? 'arena' : null, stage: titan ? 'wait' : 'idle', titan,
        frames: records.length + 1, settledMs: 10000, pid: '22', processBytes: lap * 100 });
    }
  }
  const result = lapEvidence(rows, records, 3);
  assert.deepEqual(result.gaps, []);
  assert.equal(result.trends[0].pageFootprintBytes, null);
  assert.equal(result.trends[0].monotonicallyGrowing, true);
  for (const patch of [{ pid: '23' }, { settledMs: 16 }, { x: 54 }, { page: 'other' }])
    assert.ok(lapEvidence(rows, [{ ...records[0], ...patch }, ...records.slice(1)], 3).gaps.length);
  assert.ok(lapEvidence(rows, records.slice(0, -1), 3).gaps.length);
});

test('openurl discards the prior tab prelude, retaining every subsequent navigation', () => {
  const previous = [{ mode: 'safari', seq: 129, page: 'prior' }];
  const start = { mode: 'safari', seq: 1, page: 'new' };
  const reload = { ...start, page: 'reloaded' };
  assert.deepEqual(driveRows(previous), []);
  assert.deepEqual(driveRows([...previous, start, reload]), [start, reload]);
});

test('preview only injects the observer into local HTML and accepts matching local reports', async () => {
  const rows = [];
  const handler = previewHandler({ html: '<body><canvas id="c"></canvas></body>', hashes: new Map(),
    sw: { type: 'application/javascript', bytes: 'worker' }, build: { version: 'fixture' } }, row => rows.push(row));
  const request = async (url, body, origin = 'http://localhost:6404') => {
    const req = Object.assign(Readable.from(body ? [JSON.stringify(body)] : []), {
      method: body ? 'POST' : 'GET', headers: { host: 'localhost:6404', origin }, url,
    });
    const res = { writeHead(code) { this.status = code; return this; }, end(data) { this.data = data; } };
    await handler(req, res);
    return res;
  };
  const base = '/showcase-zone-clean-room/';
  assert.match((await request(base + '?q=medium')).data, /cf4Snapshot/);
  assert.match((await request(base + 'index.html')).data, /cf4Snapshot/);
  assert.equal((await request(base + 'sw.js')).data, 'worker');
  assert.equal((await request('/other')).status, 404);
  assert.equal((await request('/ios-report', { build: 'fixture' }, 'null')).status, 404);
  await assert.rejects(request('/ios-report', { build: 'stale' }));
  assert.equal((await request('/ios-report', { build: 'fixture' })).status, 204);
  assert.deepEqual(rows, [{ build: 'fixture' }]);
});

test('headless smoke serves the original production document and worker', async () => {
  const source = isolatedTarget('smoke', '6570');
  const html = '<body><canvas id="c"></canvas></body>';
  const sw = { type: 'application/javascript', bytes: Buffer.from('verify();') };
  const handle = previewHandler({ source, html, sw, build: { version: 'fixture' },
    packs: [], assets: new Map(), hashes: new Map() }, () => assert.fail('unexpected probe'));
  for (const [path, expected] of [['?q=medium', html], ['index.html', html], ['sw.js', sw.bytes]]) {
    const req = { url: '/showcase-zone-clean-room/' + path, headers: { host: 'localhost:6570' }, method: 'GET' };
    const res = { writeHead(code) { assert.equal(code, 200); return this; }, end(data) { this.data = data; } };
    await handle(req, res);
    assert.deepEqual(res.data, expected);
  }
});

test('destination is pinned even with a different booted phone', () => {
  const target = { name: 'cratefall-17-pro', state: 'Shutdown', isAvailable: true,
    deviceTypeIdentifier: 'com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro',
    udid: '6726756B-4FCF-4990-9950-D6D035B673D8' };
  const select = (...devices) => selectDevice({ devices: { 'com.apple.CoreSimulator.SimRuntime.iOS-27-2': devices } });
  const other = { ...target, name: 'other', state: 'Booted', udid: 'other' };
  assert.equal(select(other, target).udid, target.udid);
  assert.throws(() => select(other));
  assert.throws(() => select(target, target));
  for (const change of [{ state: 'Booting' }, { isAvailable: false }, { udid: other.udid }, { deviceTypeIdentifier: 'iPad' }])
    assert.throws(() => select({ ...target, ...change }));
});

class Surface {
  handlers = {};
  classList = { add() {}, remove() {}, toggle() {} };
  dataset = {};
  style = {};
  addEventListener(name, fn) { (this.handlers[name] ??= []).push(fn); }
  dispatchEvent(e) { for (const fn of this.handlers[e.type] ?? []) fn(e); }
  querySelector() { return {}; }
  contains(el) { return el === this; }
  appendChild() {}
}

function gameSurface(t, width, height, stance, style) {
  const canvas = new Surface(), host = new Surface(), doc = new Surface();
  const form = formFor(width, height, true);
  const layout = pickLayout(form, stance, style);
  const controls = new Map();
  const pointer = class {
    constructor(type, init) { Object.assign(this, { type }, init); }
    preventDefault() {}
    stopPropagation() {}
  };
  Object.assign(host, { innerWidth: width, innerHeight: height, setTimeout });
  Object.assign(doc, {
    createElement: () => new Surface(),
    querySelector: selector => selector === '#c' ? canvas : controls.get(selector.split('"')[1]),
    elementFromPoint(x, y) {
      for (const button of controls.values()) {
        const r = button.getBoundingClientRect();
        if (x === r.left + r.width / 2 && y === r.top + r.height / 2) return button;
      }
      return canvas;
    },
  });
  for (const [name, value] of Object.entries({ window: host, document: doc, matchMedia: () => ({ matches: true }),
    innerWidth: width, innerHeight: height, PointerEvent: pointer })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    globalThis[name] = value;
    t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
  }
  host.game = { input: new Input(canvas), haptic() {}, sfx() {} };
  const hud = host.game.hud = Object.assign(Object.create(Hud.prototype), {
    game: host.game, layout, acts: {}, actsEl: new Surface(), hud: new Surface(), mirror: false,
    // This fixture builds the thumb buttons without the prompt, bars or radial menu.
    cancelPrompt: t.mock.fn(), targetHold: { cancel: t.mock.fn() }, wheel: { close: t.mock.fn() },
    applyLayout() {
      this.stickRest = { x: this.mirror ? width - layout.stick.x : layout.stick.x, y: height - layout.stick.y };
      host.game.input.stickZone = { x: layout.stick.zx, y: layout.stick.zy };
    },
  });
  hud.applyLayout();
  for (const [id, x, y, d] of layout.acts.seats) {
    if (!['attack', 'fire', 'aim', 'kit'].includes(id)) continue;
    hud.makeAct(id);
    const el = hud.acts[id].root;
    el.getBoundingClientRect = () => ({ left: (hud.mirror ? x : width - x) - d / 2, top: height - y - d / 2, width: d, height: d });
    controls.set(id, el);
  }
  // Input listens on canvas for down and on window for move, up and cancel.
  for (const name of ['pointermove', 'pointerup', 'pointercancel']) canvas.addEventListener(name, e => host.dispatchEvent(e));
  return { host, canvas, hud, input: host.game.input, controls };
}

for (const [width, height] of [[402, 874], [874, 402]]) {
  for (const [stance, style] of [['melee', 'classic'], ['shooter', 'orbit'], ['shooter', 'classic']]) {
    test(width + 'x' + height + ' ' + stance + ' ' + style + ' both hands, second pointer leaves stick active', t => {
      const { input } = gameSurface(t, width, height, stance, style);
      const rows = exerciseThumbs();
      assert.deepEqual(rows.map(r => r.mirrored), [false, true]);
      for (const r of rows) {
        assert.ok(r.stickHit && r.released && r.look);
        assert.equal(r.actions.kit, true);
        if (stance === 'shooter') {
          assert.equal(r.actions.aim, true);
          assert.equal(r.actions.fire, true);
        } else assert.equal(r.actions.attack, true);
      }
      assert.equal(input.mirror, false);
      assert.equal(input.holdingMove, false);
      assert.equal(input.zoom, 0);
    });
  }
}

test('layout release while holding move and fire clears both, late up is harmless', t => {
  const { input, hud, canvas, controls, host } = gameSurface(t, 402, 874, 'shooter', 'orbit');
  const send = (target, type, pointerId, y) => target.dispatchEvent(new PointerEvent(type, {
    pointerType: 'touch', pointerId, clientX: 90, clientY: y,
  }));
  send(canvas, 'pointerdown', 1, 750);
  send(canvas, 'pointermove', 1, 680);
  send(controls.get('fire'), 'pointerdown', 2, 700);
  input.update(0.016);
  assert.equal(input.moveY, 1);
  assert.ok(input.down('attack'));
  hud.releaseAll();
  for (const cancel of [hud.cancelPrompt, hud.targetHold.cancel, hud.wheel.close]) assert.equal(cancel.mock.callCount(), 1);
  send(host, 'pointerup', 1, 680);
  send(controls.get('fire'), 'pointerup', 2, 700);
  input.update(0.016);
  assert.equal(input.moveY, 0);
  assert.ok(!input.down('attack') && !input.holdingMove);
});

// Exercise the exact function serialized into the preview with a controlled clock.
function probe(installed = false) {
  const window = new Surface(), document = new Surface(), canvas = new Surface();
  const renderer = { quality: { name: 'medium' }, resScale: 1, pixelRatio: 2 };
  window.game = { renderer, started: true, hud: { layout: { form: 'portrait' } } };
  Object.assign(canvas, { width: 804, height: 1748, id: 'c', closest: s => s.includes('#c') ? canvas : null });
  Object.assign(document, { hidden: false, querySelector: s => s === '#c' ? canvas : null,
    querySelectorAll: () => [], createElement: () => new Surface(), body: { append() {} } });
  let tick, sample;
  const packets = [];
  const env = { window, document, innerWidth: 402, innerHeight: 874, devicePixelRatio: 2, screen: { orientation: { angle: 0 } },
    location: { pathname: '/showcase-zone-clean-room/', search: installed ? '' : '?q=medium' },
    navigator: { sendBeacon(url, body) { packets.push(body.text().then(JSON.parse)); }, standalone: installed },
    Blob, crypto, performance, matchMedia: () => ({ matches: false }), setInterval: cb => { sample = cb; },
    requestAnimationFrame: cb => { tick = cb; } };
  runInNewContext('(' + observe.toString() + ')("fixture")', env);
  const touch = (type, pointerId, isTrusted = true) => window.dispatchEvent({ type, pointerId, pointerType: 'touch', target: canvas, isTrusted });
  return { tick: t => tick(t), sample, packets, touch, renderer, hud: window.game.hud, read: window.cf4Snapshot, turn() {
    [env.innerWidth, env.innerHeight] = [env.innerHeight, env.innerWidth];
    env.screen.orientation.angle = env.innerWidth === 874 ? 90 : 0;
    window.game.hud.layout.form = env.innerWidth === 874 ? 'landscape' : 'portrait';
  }, visibility(hidden) {
    document.hidden = hidden;
    document.dispatchEvent({ type: 'visibilitychange' });
  } };
}

test('WebKit negative pointer IDs still own their HUD action', () => {
  const p = probe(true);
  p.hud.acts = { dodge: { ptr: -911294437 }, skill1: { ptr: -1 } };
  assert.deepEqual([...p.read().heldActions], ['dodge']);
});

test('observer catches planted 1.2 s freeze and scale loss but excludes time spent hidden', () => {
  const p = probe();
  p.tick(0);
  p.tick(16);
  p.renderer.resScale = 0.81;
  p.tick(1216);
  p.visibility(true);
  p.tick(2000);
  p.visibility(false);
  p.tick(5000);
  p.tick(5017);
  const r = p.read();
  assert.equal(r.frames, 3);
  assert.equal(r.over100, 1);
  assert.equal(r.worstMs, 1200);
  assert.equal(r.elapsedMs, 1233);
  assert.equal(r.p50, 17);
  assert.equal(r.p99, 1200);
  assert.equal(r.drops[0].to.scale, 0.81);
});

test('observer rejects synthetic, sequential, cancelled and duplicate pointer IDs', () => {
  const p = probe();
  p.tick(0);
  p.touch('pointerdown', 1, false);
  p.touch('pointerdown', 2);
  p.touch('pointerup', 2);
  p.touch('pointerdown', 3);
  p.touch('pointercancel', 3);
  p.touch('pointerdown', 4);
  p.touch('pointerdown', 4);
  assert.equal(p.read().pairs.portrait, undefined);
  p.touch('pointerdown', 5);
  assert.equal(p.read().pairs.portrait.length, 2);
});

test('native evidence rejects missing mode, CSS-only turn, reload, stale build and stalled return', async () => {
  const rows = [];
  const gaps = data => nativeEvidence(data, 'fixture');
  for (const installed of [false, true]) {
    const p = probe(installed);
    let now = 0;
    const frame = () => p.tick(now += 16);
    frame();
    frame();
    for (let i = 0; i < 2; i++) {
      frame();
      p.touch('pointerdown', 1);
      p.touch('pointerdown', 2);
      p.touch('pointerup', 2);
      p.touch('pointerup', 1);
      frame();
      p.sample();
      p.turn();
    }
    frame();
    p.sample();
    p.visibility(true);
    p.visibility(false);
    frame();
    frame();
    p.sample();
    rows.push(...await Promise.all(p.packets));
    if (!installed) assert.ok(gaps(rows).length);
  }
  const landscape = rows.findIndex(r => r.form === 'landscape' && r.event === 'two-touch');
  const last = rows.length - 1;
  for (const [index, change] of [[landscape, { angle: 0 }], [last, { page: 'reload' }], [last, { frames: 0 }],
    [landscape, { build: 'stale' }], [last, { pending: [1] }], [last, { errors: ['context lost'] }],
    [landscape, { event: 'sample' }], [landscape, { pending: [1] }], [landscape, { layout: 'portrait' }],
    [last, { heldActions: ['fire'] }], [last, { stickActive: true }],
    [last, { url: '/other/' }], [landscape, { url: '/showcase-zone-clean-room/' }]]) {
    const altered = structuredClone(rows);
    Object.assign(altered[index], change);
    assert.ok(gaps(altered).length, JSON.stringify(change));
  }
  assert.deepEqual(gaps(rows), []);
});

test('short readings flag occluded, undersized and unsafe targets without mixing pages', () => {
  const row = { event: 'sample', page: 'one', playing: true, layout: 'portrait', pending: [],
    targets: [{ id: 'kit', hit: false, small: true, unsafe: true }], elapsedMs: 1500 };
  const [one, two] = readings([row, row, { ...row, page: 'two', targets: [] }]);
  assert.deepEqual(one.targetIssues, ['portrait kit centre blocked', 'portrait kit under 44px', 'portrait kit outside safe area']);
  assert.equal(one.thirtyMinutesObserved, false);
  assert.deepEqual(two.targetIssues, []);
});
