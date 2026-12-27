import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { loadModelPaint, PaintLoader, refinePaint, refineScan } from '../src/gfx/paint-stream';

function browser(t: TestContext, vendor = 'Google Inc.') {
  function install(name: string, value: unknown) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    t.after(() => {
      if (old) Object.defineProperty(globalThis, name, old);
      else Reflect.deleteProperty(globalThis, name);
    });
  }
  const fetched: string[] = [], elements: string[] = [], revoked: string[] = [];
  const decodes: { orientation: string, closed: number, close: () => void }[] = [];
  install('window', { chrome: {} });
  install('navigator', { vendor });
  install('fetch', async (url: string) => {
    fetched.push(url);
    return new Response(url, { status: url.endsWith('/missing') ? 404 : 200 });
  });
  install('createImageBitmap', async (data: Blob, options: ImageBitmapOptions) => {
    assert.ok(data instanceof Blob);
    assert.equal(options.premultiplyAlpha, 'none');
    assert.equal(options.colorSpaceConversion, 'none');
    const bitmap = { orientation: options.imageOrientation!, closed: 0, close() { this.closed++; } };
    decodes.push(bitmap);
    return bitmap;
  });
  t.mock.method(THREE.ImageLoader.prototype, 'load', (url: string, ok: Function, _prog: Function, fail: Function) => {
    elements.push(url);
    if (url === 'art/preview/absent') fail(new Error('No preview'));
    else ok({ src: url });
  });
  const revoke = URL.revokeObjectURL.bind(URL);
  t.mock.method(URL, 'revokeObjectURL', (url: string) => { revoked.push(url); revoke(url); });
  return { fetched, decodes, elements, revoked };
}

test('early paint keeps previews until the first frame and upgrades in place only once', async t => {
  const { fetched, decodes, elements, revoked } = browser(t);
  const loader = new PaintLoader();
  const tex = await loader.loadAsync('art/full');
  const gone = await loader.loadAsync('art/gone');
  const missing = await loader.loadAsync('art/missing');
  const fallback = await loader.loadAsync('art/absent');
  assert.deepEqual(elements, ['art/preview/full', 'art/preview/gone', 'art/preview/missing', 'art/preview/absent', 'art/absent']);
  assert.deepEqual(fetched, []);
  const scan = new THREE.MeshStandardMaterial({ map: new THREE.Texture() });
  scan.map!.flipY = false;
  scan.userData.detailMaps = { map: 'scan.webp' };
  refineScan(scan, 'https://example.invalid/model/rock.glb');
  gone.dispose();
  const callback = t.mock.fn();
  tex.onUpdate = callback;
  await refinePaint();
  assert.deepEqual(fetched, ['art/full', 'art/missing', 'https://example.invalid/model/scan.webp']);
  assert.equal(tex.version, 2);
  assert.equal(tex.image.orientation, 'flipY');
  assert.equal(scan.map!.image.orientation, 'none');
  assert.equal(revoked.length, 2);
  tex.onUpdate!(tex);
  assert.ok(revoked.includes(tex.image.src));
  assert.equal(tex.onUpdate, callback);
  assert.equal(callback.mock.calls.length, 1);
  assert.equal(callback.mock.calls[0].arguments[0], tex);
  assert.equal(tex.version, 2);
  assert.ok(tex.clone().image.src);
  tex.dispose();
  scan.map!.dispose();
  assert.deepEqual(decodes.map(d => d.closed), [1, 1]);
  assert.equal(gone.image.src, 'art/preview/gone');
  assert.equal(missing.image.src, 'art/preview/missing');
  assert.equal(fallback.image.src, 'art/absent');
});

test('late model orientation and disposal retain a reusable full-resolution source', async t => {
  const { fetched, decodes, revoked } = browser(t);
  const tex = await loadModelPaint('art/model', true);
  assert.equal(tex.flipY, false);
  assert.equal(tex.image.orientation, 'none');
  assert.equal(decodes[0].closed, 0);
  tex.dispose();
  assert.equal(decodes[0].closed, 1);
  assert.equal(tex.image.src, revoked[0]);
  tex.dispose();
  assert.equal(decodes[0].closed, 1);
  assert.deepEqual(fetched, ['art/model']);
  await assert.rejects(loadModelPaint('art/missing', true), /404/);
});

test('Safari keeps the element upload for metal masks, even if a chrome shim is present', async t => {
  const { fetched, elements, decodes } = browser(t, 'Apple Computer, Inc.');
  const tex = await loadModelPaint('art/model', true);
  assert.equal(tex.image.src, 'art/model');
  assert.deepEqual(elements, ['art/model']);
  assert.deepEqual(fetched, []);
  assert.deepEqual(decodes, []);
});

test('failed decodes and denied fetch use the full source without requesting another preview', async t => {
  const { fetched, revoked } = browser(t);
  for (const failure of [() => { throw Error('bad options'); }, async () => { throw Error('no decoder'); }]) {
    globalThis.createImageBitmap = failure;
    const tex = await loadModelPaint('art/model', true);
    assert.ok(revoked.includes(tex.image.src));
    assert.equal(tex.onUpdate, null);
  }
  globalThis.fetch = async () => { throw Error('fetch refused'); };
  const tex = await loadModelPaint('art/direct', true);
  assert.equal(tex.image.src, 'art/direct');
  assert.deepEqual(fetched, ['art/model', 'art/model']);
});

test('a detail that loses its destination cannot replace newer work or resurrect a texture', async t => {
  const { decodes } = browser(t);
  for (const action of ['replace', 'dispose', 'flip']) {
    const material = new THREE.MeshStandardMaterial({ map: new THREE.Texture({ src: 'old' }) });
    const texture = material.map!;
    material.userData.detailMaps = { map: 'rock.webp' };
    refineScan(material, 'https://example.invalid/model.glb');
    if (action === 'replace') texture.image = { src: 'new' };
    if (action === 'dispose') texture.dispose();
    if (action === 'flip') texture.flipY = false;
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(decodes.at(-1)!.closed, 1);
    assert.equal(texture.version, action === 'flip' ? 1 : 0);
    assert.equal(texture.onUpdate, null);
    if (action === 'flip') assert.match(texture.image.src, /^blob:/);
    else assert.equal(texture.image.src, action === 'replace' ? 'new' : 'old');
  }
});

test('waiting indoors or leaving weapons unused releases copies while preserving first use', async t => {
  const { decodes, revoked } = browser(t);
  const timers = t.mock.method(globalThis, 'setTimeout', () => 81);
  const cancel = t.mock.method(globalThis, 'clearTimeout', () => {});
  const tex = await loadModelPaint('art/late', true);
  assert.equal(decodes[0].closed, 0);
  const [expire, wait] = timers.mock.calls.at(-1)!.arguments;
  assert.ok(wait > 0 && wait <= 15000);
  expire();
  assert.equal(decodes[0].closed, 1);
  assert.equal(tex.image.src, revoked[0]);
  assert.equal(tex.onUpdate, null);
  assert.equal(tex.version, 1);
  tex.dispose();
  assert.equal(decodes[0].closed, 1);
  assert.equal(cancel.mock.calls.at(-1)!.arguments[0], 81);
});
