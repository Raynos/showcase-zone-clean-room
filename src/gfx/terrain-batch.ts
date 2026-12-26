import * as THREE from 'three';
import { ChunkCull } from './chunk-cull';

export interface TerrainSlab {
  pos: Float32Array;
  nor: Float32Array;
  indices: Uint16Array;
  fine: number;
  castN: number;
  castBox: THREE.Box3;
}

/** Keep the slab LOD and steep-ground caster cuts, but submit one set of
 * visible ground faces per pass. No slab changes resolution for batching. */
export function terrainBatch(slabs: TerrainSlab[], material: THREE.Material, far: () => number, cascades: () => readonly unknown[]) {
  const vertices = slabs.reduce((n, s) => n + s.pos.length / 3, 0);
  const fine = slabs.reduce((n, s) => n + Math.max(s.fine, s.indices.length - s.fine), 0);
  const cast = slabs.reduce((n, s) => n + s.castN, 0);
  const positions = new Float32Array(vertices * 3), normals = new Float32Array(vertices * 3);
  const Indices = vertices > 65535 ? Uint32Array : Uint16Array;
  const index = new THREE.BufferAttribute(new Indices(fine + 2 * cast), 1).setUsage(THREE.DynamicDrawUsage);
  let base = 0;
  const cells = slabs.map(s => {
    positions.set(s.pos, base * 3);
    normals.set(s.nor, base * 3);
    const box = new THREE.Box3().setFromArray(s.pos);
    const src = new Indices(s.indices.length);
    for (let i = 0; i < src.length; i++) src[i] = base + s.indices[i];
    base += s.pos.length / 3;
    const runs = new ChunkCull(src, positions, null, box, 0);
    const rays = [new THREE.Vector3(Infinity), new THREE.Vector3(Infinity)];
    return {box, runs, castBox: s.castBox, fine: s.fine, cast: s.castN, rays, total: src.length, mask: 0};
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Terrain';
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 900; // expensive soil shading follows other opaque surfaces
  const light = new THREE.Vector3(), counts = [0,0,0];
  let view: THREE.Frustum, shadow: THREE.Frustum, cascade = 0;
  mesh.intersectsFrustum = f => {
    const pass = cascades().indexOf(f) + 1;
    if (pass) { shadow = f as THREE.Frustum; cascade = pass; }
    else view = f as THREE.Frustum;
    return (f as THREE.Frustum).intersectsSphere(geometry.boundingSphere!);
  };
  const pack = (pass: number, f: THREE.Frustum, camera: THREE.Camera, side = THREE.FrontSide as THREE.Side) => {
    const direction = !pass ? camera.position : side === THREE.BackSide
      ? light.setFromMatrixColumn(camera.matrixWorld, 2).negate() : light.set(0,0,0);
    const bit = 1 << pass, offset = pass ? fine + (pass-1)*cast : 0, distance = far();
    let changed = false;
    for (const cell of cells) {
      const visible = pass ? cell.cast > 0 && f.intersectsBox(cell.castBox) : f.intersectsBox(cell.box);
      if (visible !== !!(cell.mask & bit)) { cell.mask ^= bit; changed = true; }
      if (!visible) continue;
      // The shadow frustum is clipped to receivers. Test it only at slab
      // granularity, then reject just the faces culled by the depth material.
      if (pass) {
        const ray = cell.rays[pass-1];
        // The dot product can drift by at most sqrt(3) * .001, below
        // ChunkCull's .005 margin for max-component-normalized face normals.
        if (ray.distanceToSquared(direction) < 1e-6) continue;
        ray.copy(direction);
      }
      const coarse = !pass && cell.box.distanceToPoint(direction) > distance;
      const start = coarse ? cell.fine : 0, end = pass ? cell.cast : coarse ? cell.total : cell.fine;
      if (cell.runs.updateRanges(pass, pass ? null : f, direction, start, end)) changed = true;
    }
    if (changed) {
      let write = offset;
      for (const cell of cells) if (cell.mask & bit) write = cell.runs.write(pass, index.array, write);
      counts[pass] = write - offset;
      if (counts[pass]) {
        index.clearUpdateRanges();
        index.addUpdateRange(offset, counts[pass]);
        index.needsUpdate = true;
      }
    }
    geometry.setDrawRange(offset, counts[pass]);
  };
  mesh.onBeforeRender = (_r, _s, camera) => pack(0, view, camera);
  mesh.onBeforeShadow = (_r, _o, _view, camera, _g, depth) => pack(cascade, shadow, camera, depth.side);
  return mesh;
}
