import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { ChunkCull } from '../src/gfx/chunk-cull';

for (const Indices of [Uint16Array, Uint32Array]) {
  test('solid run refinement preserves winding, order and GPU ranges across all passes for ' + Indices.name, () => {
    let seed = 1123;
    const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32;
    const p = Int16Array.from({ length: 22500 }, () => Math.round(3900 * (2 * rnd() - 1)));
    const grid = new T.Matrix4().makeScale(1/1024,1/1024,1/1024).setPosition(-68, 3, 4);
    const point = (i: number) => new T.Vector3().fromArray(p, 3*i).applyMatrix4(grid);
    const src = Indices.from({length: p.length/3}, (_, i) => i);
    const box = new T.Box3().setFromPoints(Array.from(src, point));
    // Every face is in the same original 8 m tile, with or without LOD origins.
    const origins = Float32Array.from({length: src.length/3*2}, (_, i) => i % 2 ? 4 : -68);
    const old = new ChunkCull(src, p, grid, box, 60);
    const runs = new ChunkCull(src, p, grid, box, 60, origins);
    const f = new T.Frustum();
    for (const plane of f.planes) plane.constant = 10000;
    let removed = 0;
    const resident = new Indices(runs.index.count);
    const normal = new T.Vector3(), ray = new T.Vector3();
    for (let step = 0; step < 48; step++) {
      const u = Math.floor(step / 4) * .55 + (step % 4) * .002;
      for (const pass of [2,1,0,0]) {
        const direction = pass ? new T.Vector3(Math.cos(u), -.4 * pass, Math.sin(u)).normalize()
          : new T.Vector3(-68 + 11*Math.cos(u), 4, 4 + 11*Math.sin(u));
        const lo = pass ? 60 : step % 6 * 3, hi = src.length - (step % 4) * 6;
        old.updateRanges(pass, f, direction, lo, hi);
        const ref = new Indices(src.length), stop = old.write(pass, ref, 0);
        const version = runs.index.version, start = runs.start(pass);
        const n = runs.select(pass, f, direction, lo, hi);
        if (version !== runs.index.version) {
          const region = runs.index.updateRanges[0];
          assert.deepEqual(region, { start, count: n });
          resident.set(runs.index.array.subarray(start, start+n), start);
        }
        // Staging is shared. An unchanged pass must reuse only resident indices.
        runs.index.array.fill(0);
        let k = start;
        for (let i = 0; i < stop; i += 3) {
          const j = ref[i];
          if (k < start+n && resident[k] === j) {
            assert.equal(resident[k+1],ref[i+1]); assert.equal(resident[k+2],ref[i+2]);
            k += 3;
          } else {
            const t = new T.Triangle(point(j), point(j+1), point(j+2));
            ray.copy(direction);
            if (!pass) ray.sub(t.a);
            assert.ok(t.getNormal(normal).dot(ray) < 0);
            removed++;
          }
        }
        assert.equal(k, start+n);
      }
    }
    assert.ok(removed > 1000);
  });
}
