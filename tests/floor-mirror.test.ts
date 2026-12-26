import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FloorMirror } from '../src/gfx/mirror';
import type { FarCull } from '../src/gfx/farcull';
import type { Renderer } from '../src/gfx/renderer';

test('reflection and main view share the current pose, and restore automatic updates on exit', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const hand = new THREE.Group(), actor = new THREE.Group();
  scene.add(actor); actor.add(hand);
  camera.position.set(0, 3, 4);
  let updates = 0, floor: number | null = null, hidden = false;
  let fail: 'main' | 'mirror' | null = null;
  const mirror = new FloorMirror();
  mirror.plane = () => floor;
  mirror.show(actor);
  const bg = scene.background = new THREE.Color(0x102030);
  const update = scene.updateMatrixWorld.bind(scene);
  scene.updateMatrixWorld = () => { updates++; update(); };
  const ordinary = {};
  let target: object = ordinary;
  const views: number[] = [];
  const gl = {
    shadowMap: { autoUpdate: true }, getClearAlpha: () => 1, getClearColor: () => {},
    getRenderTarget: () => target, setRenderTarget(t: object) { target = t; },
    setClearColor() {}, clear() {}, info: { render: { calls: 0, triangles: 0 } },
    render(s: THREE.Scene, cam: THREE.Camera) {
      if (s.matrixWorldAutoUpdate) s.updateMatrixWorld();
      assert.equal(hidden, cam === camera);
      views.push(hand.matrixWorld.elements[12]);
      if ((cam === camera ? 'main' : 'mirror') === fail) throw Error('injected draw failure');
    },
  };
  const renderer = { width: 844, height: 390, pixelRatio: 1.5, gl, render: gl.render } as unknown as Renderer;
  const cull = { hide() { hidden = true; }, show() { hidden = false; } } as unknown as FarCull;
  const draw = () => mirror.renderFrame(renderer, scene, camera, cull, 1/60);
  actor.position.x = 2;
  for (const [i, level] of [null, 0, 1, 3.5, null].entries()) {
    hand.position.x = i; floor = level;
    views.length = 0; updates = 0; draw();
    assert.equal(updates, 1);
    assert.deepEqual(views, (i === 1 || i === 2) ? [i+2, i+2] : [i+2]);
    assert.ok(scene.matrixWorldAutoUpdate && !hidden);
  }
  floor = 0;
  for (fail of ['main','mirror'] as const) {
    assert.throws(draw, /injected draw failure/);
    assert.equal(target, ordinary);
    assert.equal(scene.background, bg);
    assert.ok(scene.matrixWorldAutoUpdate && gl.shadowMap.autoUpdate && !hidden);
  }
  fail = null; updates = 0;
  scene.matrixWorldAutoUpdate = false;
  draw();
  assert.equal(updates, 0);
  assert.equal(scene.matrixWorldAutoUpdate, false);
});
