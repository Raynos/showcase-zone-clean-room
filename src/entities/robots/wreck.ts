import { Matrix4, type BufferGeometry, type SkinnedMesh } from 'three';

// Each robot vertex is rigidly attached to one bone. Index only the visible
// full-detail outfit, once per shared geometry. The palette, camera LOD and
// shadow draw range can subsequently change without moving the contact plane.
const samples = new WeakMap<BufferGeometry, Uint32Array[]>();
function surface(mesh: SkinnedMesh) {
  const g = mesh.geometry;
  let cached = samples.get(g);
  if (cached) return cached;
  const { position, skinIndex } = g.attributes;
  const used = new Uint8Array(position.count);
  const byBone: number[][] = mesh.skeleton.bones.map(() => []);
  const ix = g.index!;
  for (let i=0, n=Math.min(g.drawRange.count,ix.count); i<n; i++) {
    const v = ix.getX(i);
    if (used[v]) continue;
    used[v] = 1;
    byBone[skinIndex.getX(v)].push(v);
  }
  cached = byBone.map(list => new Uint32Array(list));
  samples.set(g,cached);
  return cached;
}

const transform = new Matrix4();

/** Only during a fall. The outermost piece could be a tine, an antenna,
 * a turning blade or the edge of a cap. Seat that piece on the slab. */
export function wreckContact(mesh: SkinnedMesh) {
  const indices = surface(mesh), xyz = mesh.geometry.attributes.position.array;
  const { bones, boneInverses } = mesh.skeleton;
  return (floor: number, settle: boolean) => {
    let min = Infinity;
    for (let i=0; i<bones.length; i++) {
      const vertices = indices[i];
      if (!vertices.length) continue;
      const m = transform.multiplyMatrices(bones[i].matrixWorld,boneInverses[i]).multiply(mesh.bindMatrix).elements;
      const x = m[1], y = m[5], z = m[9], w = m[13];
      for (let j=0; j<vertices.length; j++) {
        const v = 3*vertices[j];
        min = Math.min(min, x*xyz[v] + y*xyz[v+1] + z*xyz[v+2] + w);
      }
    }
    const dy = floor - min;
    return settle ? dy : Math.max(0,dy);
  };
}
