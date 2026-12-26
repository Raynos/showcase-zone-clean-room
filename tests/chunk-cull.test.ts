import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ChunkCull } from '../src/gfx/chunk-cull';
import { FarCull } from '../src/gfx/farcull';
import { WallCull } from '../src/gfx/wall-cull';

test('packed colour and PCF ranges retain every potentially visible face across turns and LOD cuts', () => {
  let seed = 923;
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const p = Int16Array.from({ length: 9000 }, () => Math.round((rnd() - .5) * 24000));
  const grid = new THREE.Matrix4().makeScale(1/512, 1/512, 1/512).setPosition(-160, 8, 120);
  const point = (i: number) => new THREE.Vector3().fromArray(p, i * 3).applyMatrix4(grid);
  const src = Uint16Array.from({ length: p.length / 3 }, (_, i) => i);
  const box = new THREE.Box3().setFromPoints(Array.from(src, point));
  const runs = new ChunkCull(src, p, grid, box, 60);
  const gpu = new Uint16Array(runs.index.count);
  let version = 0, saved = 0;
  const cam = new THREE.PerspectiveCamera(52, 1.8, .1, 500);
  for (let i = 0; i < 18; i++) {
    cam.position.set(-160 + 36 * Math.sin(i), 5 + i, 120 + 40 * Math.cos(i));
    cam.lookAt(-160, 9, 120); cam.updateMatrixWorld();
    const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const pass of [2, 1, 0, 0]) {
      const v = pass ? new THREE.Vector3(Math.cos(i), -.3, Math.sin(i)).normalize() : cam.position;
      const a = pass ? 60 : 3 * i, b = src.length - 6 * i;
      const count = runs.select(pass, f, v, a, b);
      if (runs.index.version !== version) {
        const region = runs.index.updateRanges[0];
        assert.equal(region.start, runs.start(pass)); assert.equal(region.count, count);
        gpu.set(runs.index.array.subarray(region.start, region.start + count), region.start);
        version = runs.index.version;
      }
      const submitted = new Set(gpu.subarray(runs.start(pass), runs.start(pass) + count));
      assert.equal(submitted.size, count);
      for (const index of submitted) assert.ok(index >= a && index < b);
      for (let j = a; j < b; j += 3) {
        const tri = new THREE.Triangle(point(j), point(j+1), point(j+2));
        const direction = pass ? v : v.clone().sub(tri.a);
        if (tri.getNormal(new THREE.Vector3()).dot(direction) <= 0) continue;
        if (!f.intersectsBox(new THREE.Box3().setFromPoints([tri.a, tri.b, tri.c]))) continue;
        assert.ok(submitted.has(j) && submitted.has(j+1) && submitted.has(j+2));
      }
      saved += b - a - count;
    }
  }
  assert.ok(saved > 0);
});

test('a solid wall hides a box but leaves the edges, gates, rooftops and near plane open', () => {
  const walls = new WallCull(), cam = new THREE.PerspectiveCamera();
  const wall = new THREE.BoxGeometry(1, 10, 14).translate(10, 0, 0);
  walls.add(Array.from(wall.attributes.position.array), Array.from(wall.index!.array), 0, 10);
  const blocked = (x: number, y: number, z: number) => walls.hidden(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, y, z), new THREE.Vector3(2,2,2)));
  walls.update(cam, .01);
  assert.ok(blocked(20, 0, 0)); assert.ok(!blocked(4, 0, 0));
  assert.ok(!blocked(20, 10, 0)); assert.ok(!blocked(20, 0, 14));
  cam.position.set(8.5, 0, 0); walls.update(cam, .01);
  assert.ok(!blocked(20, 0, 0));
  cam.position.set(30, 0, 0); walls.update(cam, .01);
  assert.ok(blocked(0, 0, 0));
});

test('the horizon stand can turn through zero visible trees and recover its matrices', () => {
  const scene = new THREE.Scene(), group = new THREE.Group(), cam = new THREE.PerspectiveCamera(40, 1, .1, 200);
  const trees = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2);
  group.name = 'beyond'; trees.name = 'Foothill firs';
  trees.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 0, -50));
  trees.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, 50));
  scene.add(group); group.add(trees);
  const cull = new FarCull(), m = new THREE.Matrix4();
  for (const z of [50, 0, -50, 50]) {
    cam.lookAt(z ? 0 : 50, 0, z); cam.updateMatrixWorld();
    const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    cull.hide(scene, cam, 645);
    assert.equal(trees.intersectsFrustum(f), !!z);
    assert.equal(trees.count, z ? 1 : 0);
    if (z) { trees.getMatrixAt(0, m); assert.equal(m.elements[14], z); }
    cull.show();
  }
});
