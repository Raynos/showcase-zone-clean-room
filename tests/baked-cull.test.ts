import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { cullBakedPose } from '../src/gfx/baked-cull';

const colour = new T.MeshBasicMaterial(), depth = new T.MeshDepthMaterial({ side: T.BackSide });

function borrow(mesh: T.Mesh, camera: T.PerspectiveCamera, light?: T.OrthographicCamera, mat = light ? depth : colour) {
  const g = mesh.geometry, src = g.index, range = { ...g.drawRange };
  camera.updateMatrixWorld();
  light?.updateMatrixWorld();
  mesh.updateMatrixWorld();
  if (light) mesh.onBeforeShadow(null!, mesh, camera, light, g, mat, null!);
  else mesh.onBeforeRender(null!, null!, camera, g, mat, null!);
  const index = g.index!, first = g.drawRange.start;
  const out = Array.from(index.array.slice(first, first + g.drawRange.count));
  if (light) mesh.onAfterShadow(null!, mesh, camera, light, g, mat, null!);
  else mesh.onAfterRender(null!, null!, camera, g, mat, null!);
  assert.equal(g.index, src);
  assert.deepEqual(g.drawRange, range);
  return { index, out, version: index.version };
}

test('baked frames sharing one index select their own faces and restore the shared range', () => {
  const index = new T.Uint16BufferAttribute([0,1,2, 0,2,1, 0,0,1, 0,1,3], 1);
  const pose = (y: number) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([0,0,0, 1,0,0, 0,y,0, 0,.00001,0], 3));
    g.setIndex(index);
    return g;
  };
  const first = pose(1), second = pose(-1), mesh = new T.Mesh(first, colour);
  const cam = new T.PerspectiveCamera(), sun = new T.OrthographicCamera();
  cam.position.z = 12;
  cullBakedPose(mesh);
  const normal = [0,1,2, 0,0,1, 0,1,3], opposite = [0,2,1, 0,0,1, 0,1,3];
  const a = borrow(mesh, cam);
  assert.deepEqual(a.out, normal);
  assert.deepEqual(borrow(mesh, cam, sun).out, opposite);
  cam.position.x += .1;
  assert.equal(borrow(mesh, cam).version, a.version);
  mesh.geometry = second;
  assert.deepEqual(borrow(mesh, cam).out, opposite);
  assert.deepEqual(borrow(mesh, cam, sun).out, normal);
  mesh.geometry = first;
  assert.deepEqual(borrow(mesh, cam).out, normal);
  sun.rotation.y = Math.PI;
  assert.deepEqual(borrow(mesh, cam, sun).out, normal);
  mesh.rotation.y = Math.PI;
  assert.deepEqual(borrow(mesh, cam).out, opposite);
  assert.deepEqual(borrow(mesh, cam, sun).out, opposite);
  assert.deepEqual(Array.from(index.array), [0,1,2, 0,2,1, 0,0,1, 0,1,3]);
  assert.equal(borrow(mesh, cam, undefined, new T.MeshBasicMaterial({side: T.DoubleSide})).index, index);
  first.setDrawRange(3, 6);
  assert.equal(borrow(mesh, cam).index, index);
  first.setDrawRange(0, Infinity);
  mesh.scale.x = -1;
  assert.equal(borrow(mesh, cam).index, index);
});

for (const Indices of [Uint16Array, Uint32Array]) {
  test('baked colour and PCF submissions preserve order and all front-facing samples for '+Indices.name, () => {
    let seed = 1536;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32;
    const g = new T.BufferGeometry();
    const points = Float32Array.from({ length: 9000 }, () => 4 * random() - 2);
    g.setAttribute('position', new T.BufferAttribute(points, 3));
    g.setIndex(new T.BufferAttribute(Indices.from({length: 3000}, (_, i) => i), 1));
    const mesh = new T.Mesh(g, colour), cam = new T.PerspectiveCamera(), sun = new T.OrthographicCamera();
    mesh.position.set(-60, 1, -2);
    mesh.scale.set(.8, 1.2, .95);
    cullBakedPose(mesh);
    let saved = 0;
    const tri = new T.Triangle(), n = new T.Vector3(), d = new T.Vector3();
    for (let i = 0; i < 48; ++i) {
      mesh.rotation.y += i % 4 ? .013 : .7;
      cam.position.set(-70, 3, i * .1);
      sun.rotation.set(.23, .1 + i * .03, .01);
      for (const light of [undefined, sun]) {
        const {out} = borrow(mesh, cam, light);
        let k = 0;
        for (let j = 0; j < points.length / 3; j += 3) {
          if (out[k] === j) {
            assert.equal(out[k+1], j+1); assert.equal(out[k+2], j+2);
            k += 3;
            continue;
          }
          saved++;
          tri.a.fromArray(points, 3*j).applyMatrix4(mesh.matrixWorld);
          tri.b.fromArray(points, 3*j+3).applyMatrix4(mesh.matrixWorld);
          tri.c.fromArray(points, 3*j+6).applyMatrix4(mesh.matrixWorld);
          if (light) light.getWorldDirection(d); else d.subVectors(cam.position, tri.a);
          assert.ok(tri.getNormal(n).dot(d) < 0);
        }
        assert.equal(k, out.length);
      }
    }
    assert.ok(saved > 20000);
  });
}
