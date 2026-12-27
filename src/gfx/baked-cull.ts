import * as THREE from 'three';

// Each baked pose has its own positions but can share topology with the
// other frames of a walk. One signed plane per face, in that pose's space.
const planes = new WeakMap<THREE.BufferGeometry, Int8Array>();
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
function facePlanes(g: THREE.BufferGeometry, src: Uint16Array | Uint32Array) {
  const p = g.attributes.position;
  const out = new Int8Array(src.length / 3 * 4);
  for (let i = 0, k = 0; i < src.length; i += 3, k += 4) {
    a.fromBufferAttribute(p, src[i]);
    b.fromBufferAttribute(p, src[i+1]).sub(a);
    c.fromBufferAttribute(p, src[i+2]).sub(a);
    const edge = b.length() + c.length();
    b.cross(c);
    if (b.length() <= .002 * edge) continue;
    // Normal scale 120, distance scale 30. Round distance up (outward).
    // Leave tiny, degenerate and out-of-range faces as unconditional keeps.
    b.normalize();
    const d = Math.ceil(-30 * b.dot(a));
    if (!(Math.abs(d) <= 127)) continue;
    out[k] = Math.round(120 * b.x);
    out[k+1] = Math.round(120 * b.y);
    out[k+2] = Math.round(120 * b.z);
    out[k+3] = d;
  }
  planes.set(g, out);
  return out;
}

const inverse = new THREE.Matrix4(), ray = new THREE.Vector3();

// Keep two uploads per actor, independent of the number of baked frames.
// Both directional cascades have the same facing test.
function stream() {
  const origin = new THREE.Vector3();
  let radius = 0, count = 0;
  let previous: THREE.BufferGeometry | undefined, packed: THREE.BufferAttribute;
  return (g: THREE.BufferGeometry, src: Uint16Array | Uint32Array, shadow: boolean) => {
    if (previous !== g || origin.distanceToSquared(ray) >= radius * radius) {
      if (!packed || packed.count < src.length || packed.array.constructor !== src.constructor) {
        packed = new THREE.BufferAttribute(src.slice(), 1).setUsage(THREE.DynamicDrawUsage);
      }
      const dest = packed.array, f = planes.get(g) ?? facePlanes(g, src);
      const {x, y, z} = origin.copy(ray);
      const range = shadow ? 1 : Math.max(1, ray.length());
      // The signed distance changes by at most the eye's travel. Keep
      // grazing faces too, with room for the <1% normal rounding error.
      radius = .05 * range;
      const limit = -120 * (.08 * range + radius + (shadow ? 0 : .15));
      const w = shadow ? 0 : 4;
      count = 0;
      for (let i = 0, j = 0; i < src.length; i += 3, j += 4) {
        if (x*f[j] + y*f[j+1] + z*f[j+2] + w*f[j+3] < limit) continue;
        dest[count++] = src[i]; dest[count++] = src[i+1]; dest[count++] = src[i+2];
      }
      previous = g;
      packed.clearUpdateRanges();
      if (count) packed.addUpdateRange(0, count);
      packed.needsUpdate = true;
    }
    g.setIndex(packed);
    g.setDrawRange(0, count);
  };
}

/** Opt-in for the ordinary, immutable walk-cycle meshes made by rig.bake.
 * Each draw borrows the index only after the native pose has been selected. */
export function cullBakedPose(mesh: THREE.Mesh) {
  const colour = stream(), depth = stream();
  let original: THREE.BufferAttribute | null = null, count = 0;
  function prepare(g: THREE.BufferGeometry, cam: THREE.Camera, mat: THREE.Material, shadow: boolean) {
    const index = g.index;
    if (!index || g.drawRange.start || g.drawRange.count < index.count ||
        mat.side !== (shadow ? THREE.BackSide : THREE.FrontSide) || (mat as THREE.MeshBasicMaterial).wireframe ||
        (shadow ? !(cam as THREE.OrthographicCamera).isOrthographicCamera : !(cam as THREE.PerspectiveCamera).isPerspectiveCamera) ||
        !(mesh.matrixWorld.determinant() > .01)) return;
    const src = index.array;
    if (!(src instanceof Uint16Array || src instanceof Uint32Array)) return;
    original = index;
    count = g.drawRange.count;
    inverse.copy(mesh.matrixWorld).invert();
    if (shadow) ray.setFromMatrixColumn(cam.matrixWorld, 2).transformDirection(inverse).negate();
    else ray.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inverse);
    (shadow ? depth : colour)(g, src, shadow);
  }
  function restore(g: THREE.BufferGeometry) {
    if (!original) return;
    g.setIndex(original);
    g.setDrawRange(0, count);
    original = null;
  }
  mesh.onBeforeRender = (_r, _s, cam, g, mat) => prepare(g, cam, mat, false);
  mesh.onAfterRender = (_r, _s, _c, g) => restore(g);
  mesh.onBeforeShadow = (_r, _o, _v, cam, g, mat) => prepare(g, cam, mat, true);
  mesh.onAfterShadow = (_r, _o, _v, _c, g) => restore(g);
}
