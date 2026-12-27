import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { prepareSharedMaps } from '../src/gfx/shared-maps';
import { stagePaint, trackModelPaint } from '../src/gfx/paint-upload';
import { fieldstoneFor, FarCull } from '../src/gfx/farcull';

test('preflight submits shared textures once and leaves actor paint, incomplete images and mirrors alone', () => {
  const make = () => {
    const map = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    map.needsUpdate = true;
    return map;
  };
  const ground = make(), lights = make(), occlusion = make(), mirror = new THREE.WebGLRenderTarget(2, 2);
  mirror.texture.needsUpdate = true;
  const uniforms = {
    uColorMap: { value: ground }, uYardLamp: { value: [lights] }, uYardMap: { value: [occlusion, null, null, mirror.texture] },
    uModelMap: { value: make() }, uAtlas: { value: new THREE.Texture() }, uTex: { value: mirror.texture },
  };
  const uploaded: THREE.Texture[] = [];
  const renderer = { properties: { get: () => ({ uniforms }) }, initTexture: (t: THREE.Texture) => uploaded.push(t) };
  prepareSharedMaps(renderer as unknown as THREE.WebGLRenderer, new Set([new THREE.Material(), new THREE.Material()]));
  assert.deepEqual(uploaded, [ground, lights, occlusion]);
});

test('a large paint is published only after its last band and an interrupted upload releases the private texture', async t => {
  const names = ['requestAnimationFrame', 'document'];
  const saved = names.map(key => Object.getOwnPropertyDescriptor(globalThis, key));
  t.after(() => names.forEach((key, i) => {
    if (saved[i]) Object.defineProperty(globalThis, key, saved[i]!);
    else Reflect.deleteProperty(globalThis, key);
  }));
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false } });
  Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: (fn: () => void) => queueMicrotask(fn) });
  for (const cancel of [true, false]) {
    const preview = {} as HTMLImageElement, original = {} as HTMLImageElement;
    const map = new THREE.Texture(preview);
    map.flipY = false;
    let closed = 0, disposed = 0, published = 0;
    const bitmap = { width: 2048, height: 2560, close() { closed++; } } as ImageBitmap;
    const bands: number[] = [];
    const renderer = {
      properties: { has: () => true }, capabilities: { maxTextureSize: 4096 },
      getContext: () => ({ isContextLost: () => false }),
      initTexture(dst: THREE.Texture) {
        assert.equal(dst.source.dataReady, false);
        if (dst === map) { published++; assert.equal(bands.length, 5); }
        else dst.addEventListener('dispose', () => { disposed++; });
      },
      copyTextureToTexture(src: THREE.Texture, dst: THREE.Texture, box: THREE.Box2, at: THREE.Vector2) {
        assert.equal(map.image, preview);
        assert.equal(src.image, bitmap);
        assert.equal(dst.mipmapsAutoUpdate, false);
        assert.ok(box.min.equals(at));
        assert.deepEqual(box.max.toArray(), [2048, at.y + 512]);
        bands.push(at.y);
      },
    };
    trackModelPaint(map, renderer as unknown as THREE.WebGLRenderer);
    assert.equal(await stagePaint(map, bitmap, original, () => !cancel || bands.length < 2), !cancel);
    assert.deepEqual(bands, cancel ? [0, 512] : [0, 512, 1024, 1536, 2048]);
    assert.equal(disposed, 1);
    assert.equal(published, cancel ? 0 : 1);
    assert.equal(closed, published);
    assert.equal(map.image, cancel ? preview : original);
    assert.equal(map.source.dataReady, true);
  }
});

test('fieldstone preflight and culling use the same colour programs without modifying live beds', () => {
  const group = new THREE.Group(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  group.name = 'Highland fieldstone';
  scene.add(group);
  const geo = new THREE.BoxGeometry(), mat = new THREE.MeshStandardMaterial();
  for (let i = 0; i < 2; i++) {
    const lod = new THREE.LOD();
    for (const distance of [0, 47]) {
      const mesh = new THREE.InstancedMesh(geo, mat, 1);
      mesh.computeBoundingSphere();
      lod.addLevel(mesh, distance);
    }
    group.add(lod);
  }
  const beds = fieldstoneFor(group)!;
  assert.equal(group.children.length, 2);
  const cull = new FarCull();
  cull.hide(scene, camera, 800);
  for (const mesh of beds.meshes) {
    assert.equal(mesh.parent, group);
    assert.match(mesh.material.customProgramCacheKey(), /\|fieldstone$/);
  }
  cull.show();
  assert.equal(group.children.length, 2);
  assert.ok(beds.meshes.every(mesh => mesh.parent === null));
});
