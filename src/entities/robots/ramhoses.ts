import { Bone, CubicBezierCurve3, Vector3 } from 'three';

// Each centreline has six chords. On a cubic with both ferrules pointing
// outward, each chord is a fixed part of the span plus a part of each tangent.
const chords = Array.from({ length: 6 }, (_, i) => {
  const a = i / 6, b = (i + 1) / 6;
  return {
    span: b*b*(3-2*b) - a*a*(3-2*a),
    inlet: 3*(b*(1-b)**2 - a*(1-a)**2),
    outlet: 3*(b*b*(1-b) - a*a*(1-a)),
  };
});

/** Bend the two cut-to-length service loops as the cylinder swings. All
 * stations drive the existing skinned mesh, including at the distant LOD. */
export function ramHoses(bones: Record<string, Bone>, barrel: Bone, side: number) {
  const outward = new Vector3(side, 0, 0), exit = new Vector3();
  const previous = barrel.quaternion.clone();
  let placed = false;
  const name = side > 0 ? 'hoseL' : 'hoseR';
  const lines = [0, 1].map(j => {
    const joints = Array.from({ length: 7 }, (_, i) => bones[name + j + '_' + i]);
    const rest = joints.map(joint => joint.position.clone());
    const tangent = rest.map((_, i) => rest[Math.min(6, i+1)].clone().sub(rest[Math.max(0, i-1)]).normalize());
    const port = new Vector3(side*.168, .092+j*.060, -.042+j*.060);
    const curve = new CubicBezierCurve3(rest[0], new Vector3(), new Vector3(), rest[6].clone());
    const cut = rest.reduce((length, p, i) => length + (i ? p.distanceTo(rest[i-1]) : 0), 0);
    return { joints, tangent, curve, port, cut, bow: cut / 2 };
  });
  const span = new Vector3(), live = new Vector3();
  return () => {
    if (placed && 1 - Math.abs(barrel.quaternion.dot(previous)) < 2e-8) return;
    placed = true;
    previous.copy(barrel.quaternion);
    exit.copy(outward).applyQuaternion(previous);
    for (const line of lines) {
      const { joints, tangent, curve, port, cut } = line;
      curve.v3.copy(port).applyQuaternion(previous).add(barrel.position);
      span.subVectors(curve.v3, curve.v0);
      let low = 0, high = cut, bow = line.bow;
      // Solve for the bend depth from the previous pose. The derivative is
      // the projection of each chord's growth onto its current direction.
      for (let pass = 0; pass < 9; pass++) {
        let length = 0, derivative = 0;
        for (const c of chords) {
          const dx = c.inlet*side + c.outlet*exit.x, dy = c.outlet*exit.y, dz = c.outlet*exit.z;
          const x = c.span*span.x + bow*dx, y = c.span*span.y + bow*dy, z = c.span*span.z + bow*dz;
          const size = Math.sqrt(x*x + y*y + z*z);
          length += size;
          derivative += (x*dx + y*dy + z*dz) / size;
        }
        const error = length - cut;
        if (Math.abs(error) < .000025) break;
        if (error < 0) low = bow; else high = bow;
        const next = bow - error / derivative;
        bow = next > low && next < high ? next : (low + high) / 2;
      }
      line.bow = bow;
      curve.v1.copy(curve.v0).addScaledVector(outward, bow);
      curve.v2.copy(curve.v3).addScaledVector(exit, bow);
      for (let i = 0; i < joints.length; i++) curve.getPoint(i / 6, joints[i].position);
      for (let i = 0; i < joints.length; i++) {
        live.subVectors(joints[Math.min(6, i+1)].position, joints[Math.max(0, i-1)].position).normalize();
        joints[i].quaternion.setFromUnitVectors(tangent[i], live);
      }
    }
  };
}
