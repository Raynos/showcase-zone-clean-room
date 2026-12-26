import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installPerf } from '../src/ui/perf';

test('a one-frame resolution dip during a 1.2 s freeze survives recovery and automatic stop', (t) => {
  const elements: Record<string, any[]> = {};
  const createElement = (tag: string) => {
    const classes = new Set<string>();
    const e = { append() {}, addEventListener() {}, classList: {
      add: (x: string) => classes.add(x), remove: (x: string) => classes.delete(x), contains: (x: string) => classes.has(x),
    } };
    (elements[tag] ??= []).push(e);
    return e;
  };
  let now = 0, frame!: (now: number) => void;
  const tick = (dt: number) => frame(now += dt);
  const globals = {
    document: { createElement, head: { appendChild() {} }, body: { appendChild() {} }, addEventListener() {} },
    innerWidth: 800, innerHeight: 400, devicePixelRatio: 1,
    requestAnimationFrame: (cb: typeof frame) => { frame = cb; },
    setInterval: () => 0,
  };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => { if (old) Object.defineProperty(globalThis, key, old); else Reflect.deleteProperty(globalThis, key); });
  }
  t.mock.method(performance, 'now', () => now);
  const info = { render: { calls: 120, triangles: 450000 }, memory: { textures: 9, geometries: 27 } };
  const domElement = { width: 800, height: 400 };
  const renderer = { gl: { info, domElement }, quality: { name: 'medium' }, resScale: 1, pixelRatio: 1 };
  installPerf({ renderer, mirror: { calls: 3, tris: 1500 } } as any);
  const record = elements.button[0], report = elements.pre[0];
  record.onclick();
  tick(16);
  renderer.resScale = renderer.pixelRatio = .75;
  domElement.width = 600; domElement.height = 300;
  info.render.triangles = 899001;
  tick(1200);
  renderer.resScale = renderer.pixelRatio = 1;
  domElement.width = 800; domElement.height = 400; info.render.triangles = 100;
  while (now < 30000) tick(16);
  assert.match(report.textContent, /max 1200/);
  assert.match(report.textContent, /freezes >100 ms 1 · ≥1 s 1/);
  assert.match(report.textContent, /start 1.00 min 0.75 now 1.00 · drops 1/);
  assert.match(report.textContent, /min 600x300 · pixel count drops 1/);
  assert.match(report.textContent, /peak draw calls 123 · peak triangles 900501/);
  record.onclick(); record.onclick();
  assert.match(report.textContent, /0 frames/);
  assert.doesNotMatch(report.textContent, /NaN|Infinity/);
});
