import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChunkCull } from '../src/gfx/chunk-cull';
import { WallCull, wallViews, wallParts } from '../src/gfx/wall-cull';
import { FarCull } from '../src/gfx/farcull';
import { CasterHull } from '../src/gfx/caster-hull';
import { batchRigidCasters } from '../src/gfx/rigid-casters';
import { Chunks, CASTER } from '../src/world/chunks';
import { meadowMesh } from '../src/gfx/meadow';
import { PaintLoader } from '../src/gfx/paint-stream';
import { boundWater, SceneCopy, SSRU } from '../src/gfx/ssr';
import { Environment } from '../src/world/environment';

function view(camera: THREE.PerspectiveCamera) {
  camera.updateMatrixWorld();
  return new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
}

test('meadow draws only visible stands in depth order and recovers from an empty view', () => {
  const stand = (z: number) => new THREE.PlaneGeometry(.5, .5).translate(0, 0, z);
  const mesh = meadowMesh([stand(-8), stand(-4), stand(6)], new THREE.MeshStandardMaterial());
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 30);
  const index = mesh.geometry.index!;
  const draw = (x: number, z: number) => {
    camera.lookAt(x, 0, z);
    if (!mesh.intersectsFrustum(view(camera))) return [];
    mesh.onBeforeRender(null!, null!, camera, mesh.geometry, mesh.material, null!);
    return Array.from(index.array.slice(0, mesh.geometry.drawRange.count)).filter((_, i) => i % 6 === 0);
  };
  assert.deepEqual(draw(0, -1), [4, 0]);
  const version = index.version;
  assert.deepEqual(draw(0, -1), [4, 0]);
  assert.equal(index.version, version);
  assert.deepEqual(draw(1, 0), []);
  assert.deepEqual(draw(0, 1), [8]);
  assert.deepEqual(draw(0, -1), [4, 0]);
  assert.equal(mesh.receiveShadow, true);
});

test('water uses flat bounds, retains lapping shore, and never suppresses wet ground history', () => {
  const copy = new SceneCopy(), camera = new THREE.PerspectiveCamera(20, 1, .1, 200);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(32, 32).rotateX(-Math.PI/2));
  const depth = new Uint16Array(64 * 64).fill(THREE.DataUtils.toHalfFloat(-1));
  depth[32 * 64 + 32] = THREE.DataUtils.toHalfFloat(-.019);
  boundWater(lake, {depth, resolution: 64, radius: 32});
  copy.water.add(lake);
  const rt = new THREE.WebGLRenderTarget(64, 64);
  const gl = {autoClear: true, setRenderTarget() {}, render() {}} as THREE.WebGLRenderer;
  const step = (x: number, tier: string, gloss = 0) => {
    camera.position.set(x, 2, 0); camera.lookAt(x, 0, 0);
    assert.ok(view(camera).intersectsObject(lake));
    copy.after(gl, rt, camera, tier, gloss, false, 0);
    return [copy.took, copy.drew];
  };
  assert.deepEqual(step(-16, 'medium'), [0, 0]);
  assert.deepEqual(step(-16, 'medium', .8), [1, 0]);
  assert.equal(SSRU[16], 1);
  assert.deepEqual(step(.5, 'medium'), [1, 1]);
  assert.deepEqual(step(-16, 'low'), [0, 0]);
  assert.deepEqual(step(.5, 'low'), [0, 1]);
  const vat = new THREE.Mesh(new THREE.PlaneGeometry(36, 28).rotateX(-Math.PI/2));
  boundWater(vat);
  camera.position.set(0, 4, 0); camera.lookAt(0, 7, 0);
  assert.ok(view(camera).intersectsObject(vat));
  assert.ok(!vat.intersectsFrustum(view(camera)));
  camera.lookAt(0, 0, -4);
  assert.ok(vat.intersectsFrustum(view(camera)));
});

test('shadow-first selection pays detail once and uses the latest eye, lens and cast settings', () => {
  const p = new Float32Array([0,0,0, 1,0,0, 0,1,0]);
  const runs = new ChunkCull(new Uint16Array([0,1,2]), p, null,
    new THREE.Box3().setFromArray(p), 0, new Float32Array([1,1]));
  const eye = new THREE.Vector3(40,0,2), light = new THREE.Vector3(0,0,1);
  const f = new THREE.Frustum();
  let calls = 0;
  const from = () => 0, to = (size: number) => { calls++; return size < 10 ? 3 : 0; };
  runs.detail(eye, 1, from, to, 1);
  runs.detail(eye.set(14,0,2), 1, from, to, 2);
  eye.x = 200;
  assert.equal(calls, 0);
  assert.equal(runs.select(2, f, light, 0, 3), 0);
  assert.equal(runs.select(0, f, light, 0, 3), 3);
  runs.detail(eye.set(14,0,2), 1, from, to, 2);
  runs.select(1, f, light, 0, 3);
  assert.equal(calls, 2);
  runs.detail(eye, 1, from, to, 1);
  assert.equal(runs.select(1, f, light, 0, 3), 3);
  runs.detail(eye, 2, from, to, 1);
  assert.equal(runs.select(0, f, light, 0, 3), 0);
});

test('far shadow reuse requires matching projection including FOV, aspect and clip planes', t => {
  t.mock.method(PaintLoader.prototype, 'load', () => new THREE.Texture());
  const doc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {configurable:true, value: {baseURI:'http://localhost/'}});
  t.after(() => { if (doc) Object.defineProperty(globalThis, 'document', doc); else Reflect.deleteProperty(globalThis, 'document'); });
  const env = new Environment(new THREE.Scene());
  env.farEvery = 2;
  const cam = new THREE.PerspectiveCamera(52, 2, .3, 1500), sh = env.sun.shadow;
  const map = new THREE.WebGLRenderTarget(64, 32);
  sh.map = map;
  env.sun.position.set(10,20,5); env.sun.updateMatrixWorld();
  const held = () => { cam.updateProjectionMatrix(); sh.updateMatrices(env.sun, cam); return map.scissorTest; };
  assert.equal(held(), false);
  assert.equal(held(), true);
  assert.equal(held(), false);
  for (const change of [{fov:53}, {aspect:1.9}, {near:.05}, {far:1000}]) {
    Object.assign(cam, change);
    assert.equal(held(), false);
    assert.equal(held(), true);
    assert.equal(held(), false);
  }
});

test('wall columns keep independent depths, overhead gaps and partial silhouettes', () => {
  const camera = new THREE.PerspectiveCamera(), walls = new WallCull();
  const add = (x: number, y: number, h: number, w: number) => {
    const wall = new THREE.BoxGeometry(.2, h, w).translate(x, y, 0);
    walls.add(Array.from(wall.attributes.position.array), Array.from(wall.index!.array), 0, 10);
  };
  const blocked = (x: number, y: number, z = 0) =>
    walls.hidden(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x,y,z), new THREE.Vector3(.5,.5,.5)));
  add(10, 0, 4, 14);
  add(16, 3, 12, 20);
  add(20, 17, 6, 20);
  walls.update(camera, .01);
  assert.ok(blocked(13, 0));
  assert.ok(!blocked(13, 5));  // in front of the tall wall
  assert.ok(blocked(30, 9));
  assert.ok(!blocked(30, 9, 19)); // partially outside the tall wall
  assert.ok(!blocked(30, 19)); // gap between walls
  assert.ok(blocked(30, 24));
  assert.ok(!blocked(30, 34));
  camera.position.x = 21;
  walls.update(camera, .01);
  assert.ok(!blocked(30, 9));
});

test('leaf batch preserves cell order, LOD cuts, probe geometry and independent cascades', t => {
  const material = new THREE.MeshBasicMaterial();
  const cells = [-8, -4, 4, 8, 12, 16, 20, 24].map(z => {
    const g = new THREE.PlaneGeometry().translate(0, 0, z);
    g.setAttribute('aNL', g.attributes.normal);
    g.computeBoundingBox(); g.computeBoundingSphere();
    return {
      mesh: new THREE.Mesh(g, material), box: g.boundingBox!, main: 6, start: 0, flat: 0, total: 6,
      cast: 0, always: 3, sizes: new Float32Array([1]), counts: new Uint32Array([6]),
      tSizes: new Float32Array(), tCounts: new Uint32Array(), uploaded: false, force: false,
      bias: 0, off: false, cls: 'near', vbytes: 36,
    };
  });
  const batch = new Chunks()['batchLeaves'](cells, material), g = batch.geometry, index = g.index!;
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 50);
  const frusta = CASTER.frusta;
  t.after(() => { CASTER.frusta = frusta; });
  CASTER.frusta = [view(cam), view(cam)];
  const draw = (cascade = -1) => {
    const f = cascade < 0 ? view(cam) : CASTER.frusta[cascade] as THREE.Frustum;
    if (!batch.intersectsFrustum(f)) return [];
    if (cascade < 0) batch.onBeforeRender(null!, null!, cam, g, material, null!);
    else batch.onBeforeShadow(null!, null!, cam, new THREE.OrthographicCamera(), g, material, null!);
    const {start, count} = g.drawRange;
    return Array.from(index.array.slice(start, start + count)).filter((_,i) => i % 3 === 0).map(v => v >> 2);
  };
  assert.deepEqual(draw(), [1,1,0,0]);
  assert.equal(cells[0].mesh.layers.isEnabled(0), false);
  assert.equal(cells[1].mesh.geometry.index!.array[0], 4);
  cells[0].flat = 3;
  assert.deepEqual(draw(0), [0,1,1]);
  cells[1].cast = 2;
  assert.deepEqual(draw(1), [0,1]);
  const version = index.version;
  assert.deepEqual(draw(), [1,1,0,0]);
  assert.equal(index.version, version);
  cells[0].start = 3;
  assert.deepEqual(draw(), [1,1,0]);
  cam.lookAt(0,0,1);
  assert.equal(draw().length, 12); // borrows both cascade regions
  assert.deepEqual(draw(0), [0,1]);
  cells[1].mesh.visible = false;
  cam.lookAt(0,0,-1);
  assert.deepEqual(draw(), [0]);
});

test('cascade hull keeps every swept corner, offscreen casters and filter padding', () => {
  const hull = new CasterHull(), f = new THREE.Frustum();
  for (const p of f.planes) p.setComponents(0,1,0,1e5);
  const corners = Array.from({length:8}, (_,k) => {
    const d = k & 4 ? 8 : 1;
    return new THREE.Vector3(k & 1 ? d : -d, k & 2 ? d : -d, -d);
  });
  for (const sun of [new THREE.Vector3(1,0,0), new THREE.Vector3(.4,1,.3), new THREE.Vector3(0,0,-1)]) {
    const light = new THREE.Matrix4().lookAt(sun, new THREE.Vector3(), new THREE.Vector3(0,1,0));
    hull.fit(f, corners, light, .5);
    for (const corner of corners) for (const d of [0,1,100]) {
      const p = corner.clone().addScaledVector(sun,d);
      assert.ok(f.intersectsBox(new THREE.Box3().setFromCenterAndSize(p, new THREE.Vector3(.1,.1,.1))));
      assert.ok(f.intersectsSphere(new THREE.Sphere(p,.01)));
    }
    assert.ok(f.intersectsSphere(new THREE.Sphere(new THREE.Vector3(0,0,-.4),.15)));
    assert.ok(!f.intersectsSphere(new THREE.Sphere(new THREE.Vector3(-30,0,-5),1)));
  }
  hull.clear();
  assert.ok(f.intersectsSphere(new THREE.Sphere(new THREE.Vector3(-30,0,-5),1)));
});

test('wall parts use current pose, preserve active casters and return after the draw', () => {
  const camera = new THREE.PerspectiveCamera(), scene = new THREE.Scene(), cull = new FarCull();
  const walls = new WallCull(), wall = new THREE.BoxGeometry(1, 8, 8).translate(10,0,0);
  walls.add(Array.from(wall.attributes.position.array), Array.from(wall.index!.array), 0, 10);
  walls.update(camera, .01); wallViews.set(camera, walls);
  const frame = new THREE.Group();
  const body = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  body.boundingSphere = new THREE.Sphere(new THREE.Vector3(),1);
  body.boundingBox = body.boundingSphere.getBoundingBox(new THREE.Box3());
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3,2));
  sign.position.set(0,0,100);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(2,4,2));
  const mirror = new THREE.Mesh(new THREE.BoxGeometry());
  mirror.layers.enable(6);
  for (const m of [body, sign, blade, mirror]) { frame.add(m); wallParts.add(m); }
  body.castShadow = blade.castShadow = true;
  scene.add(frame); frame.position.set(180,0,0);
  scene.updateMatrixWorld();
  cull.hide(scene,camera,1200);
  assert.deepEqual([body.visible, sign.visible, blade.visible, mirror.visible], [false,false,false,true]);
  cull.show();
  assert.ok(body.visible && body.castShadow && blade.visible && blade.castShadow && sign.visible);
  sign.rotation.y = Math.PI;
  blade.position.y = 100;
  body.position.z = 100;
  cull.hide(scene,camera,1200);
  assert.ok(body.visible && blade.visible && sign.visible);
  cull.show();
  frame.position.x = 20; body.position.z = blade.position.y = 0;
  scene.updateMatrixWorld();
  cull.hide(scene,camera,1200);
  assert.ok(body.visible && body.castShadow && blade.visible && blade.castShadow);
  cull.show();
});

test('rigid shadow batch uses each cascade, current transforms and no colour draw', () => {
  const a = new THREE.Mesh(new THREE.PlaneGeometry());
  const b = new THREE.Mesh(new THREE.PlaneGeometry().toNonIndexed());
  a.castShadow = b.castShadow = true;
  a.position.z = -4; b.position.z = 4;
  a.updateMatrixWorld(); b.updateMatrixWorld();
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 30);
  const near = view(cam);
  cam.lookAt(0,0,1);
  const far = view(cam);
  const batch = batchRigidCasters([a,b], () => [near,far])!;
  assert.ok(batch.castShadow && !a.castShadow && !b.castShadow);
  assert.ok(!batch.intersectsFrustum(view(cam)));
  const g = batch.geometry, index = g.index!;
  assert.ok(batch.intersectsFrustum(near));
  assert.equal(g.drawRange.count, 6);
  assert.equal(index.array[0], 0);
  assert.ok(batch.intersectsFrustum(far));
  assert.deepEqual(Array.from(index.array.slice(0,6)), [4,5,6,7,8,9]);
  const version = index.version;
  assert.ok(batch.intersectsFrustum(far));
  assert.equal(index.version, version);
  b.visible = false;
  assert.ok(!batch.intersectsFrustum(far));
  b.visible = true;
  b.position.z = -5; b.updateMatrixWorld();
  assert.ok(batch.intersectsFrustum(near));
  assert.equal(g.drawRange.count, 12);
  const shader = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: THREE.ShaderLib.depth.vertexShader };
  batch.customDepthMaterial!.onBeforeCompile(shader as never, null!);
  assert.ok(shader.vertexShader.includes('partView[int(part)]'));
  batch.onBeforeShadow(null!, batch, cam, cam, g, batch.customDepthMaterial!, null!);
  assert.deepEqual(shader.uniforms.partView.value[1], new THREE.Matrix4().multiplyMatrices(cam.matrixWorldInverse, b.matrixWorld));
});
