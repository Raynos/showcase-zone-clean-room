import { Euler, Quaternion, Vector3 } from 'three';
import type { Bone, Object3D } from 'three';

// Lowest corners of the adjustable jaw at the end of the gloved wrist.
// Each cheek is sampled because the yard climbs across the tool as well as along it.
const jaw = [[-.517, 1.95], [-.508, 2.14], [-.420, 2.25], [.315, 2.22]] as const;

export function wrenchFooting(root: Object3D, forearm: Bone, wrist: Bone, groundAt?: (x: number, z: number) => number) {
  const point = new Vector3();
  function clearance(angle: number) {
    const cs = Math.cos(angle), sn = Math.sin(angle);
    let low = Infinity;
    for (const [y,z] of jaw) {
      for (const side of [-.143,.143]) {
        point.set(side, wrist.position.y + y*cs - z*sn, y*sn + z*cs).applyMatrix4(forearm.matrixWorld);
        const floor = groundAt?.(point.x,point.z) ?? root.position.y;
        low = Math.min(low, point.y - floor);
      }
    }
    return low;
  }
  return (pitch: number, plant: number) => {
    wrist.rotation.x = pitch;
    forearm.updateWorldMatrix(true, false);
    const gap = clearance(pitch), target = plant > .001 ? .007 : .06;
    if (plant < .001 && gap >= target) return;
    let lo = -.55, hi = 2.06;
    for (let i = 0; i < 10; i++) {
      const mid = (lo + hi) * .5;
      if (clearance(mid) > target) lo = mid;
      else hi = mid;
    }
    wrist.rotation.x += (lo - pitch) * (gap < target ? 1 : plant);
  };
}

// The upper frame and shin have offset journals. Use their native lengths
// and rest angles so the thigh remains pinned as the boss lowers its weight.
const thighLength = Math.hypot(.56,.06), shinLength = Math.hypot(.40,.05);
const thighRest = Math.atan2(.06,.56), shinRest = Math.atan2(-.05,.40);

export function foremanBoots(root: Object3D, hips: Bone, bones: Record<string,Bone>, size: number, groundAt?: (x: number,z: number) => number) {
  const limbs = ['L','R'].map(side => ({
    hip: bones['leg'+side], knee: bones['shin'+side], boot: bones['boot'+side],
    ankle: new Vector3(), orientation: new Quaternion(),
  }));
  const point = new Vector3(), slope = new Euler(0,0,0,'YXZ'), inverse = new Quaternion();
  return (strideL: number, strideR: number, liftL: number, liftR: number) => {
    const yaw = root.rotation.y, sin = Math.sin(yaw), cos = Math.cos(yaw);
    let squat = 0;
    for (const [i,{hip,ankle,orientation}] of limbs.entries()) {
      hip.position.y = 0;
      const z = .01 + (i === 0 ? strideL : strideR)*.82;
      ankle.set(root.position.x+(cos*hip.position.x + sin*z)*size, 0,
        root.position.z+(cos*z - sin*hip.position.x)*size);
      const ground = (dx: number,dz: number) =>
        groundAt?.(ankle.x+(cos*dx+sin*dz)*size,ankle.z+(cos*dz-sin*dx)*size) ?? root.position.y;
      slope.set(-Math.atan2(ground(0,.55)-ground(0,-.32),.87*size), yaw,
        Math.atan2(ground(.27,.1)-ground(-.27,.1),.54*size),'YXZ');
      orientation.setFromEuler(slope);
      let height = -Infinity;
      for (const x of [-.28,.28]) for (const toe of [-.32,.56]) {
        point.set(x,-.245,toe).multiplyScalar(size).applyQuaternion(orientation);
        const floor = groundAt?.(ankle.x+point.x, ankle.z+point.z) ?? root.position.y;
        height = Math.max(height, floor-point.y);
      }
      ankle.y = height + (.010 + (i === 0 ? liftL : liftR))*size;
      hips.worldToLocal(point.copy(ankle)).sub(hip.position);
      const down = Math.sqrt(Math.max(.01,(thighLength+shinLength-.004)**2-point.x**2-point.z**2));
      squat = Math.max(squat, -point.y-down);
    }
    hips.position.y -= squat;
    for (const {hip,knee,boot,ankle,orientation} of limbs) {
      hips.worldToLocal(point.copy(ankle)).sub(hip.position);
      const down = Math.hypot(point.x,point.y);
      const d = Math.max(.13,Math.min(thighLength+shinLength-.0001,Math.hypot(down,point.z)));
      const cosine = (d*d + thighLength**2 - shinLength**2)/(2*d*thighLength);
      const upper = Math.atan2(point.z,down) + Math.acos(Math.min(1,Math.max(-1,cosine)));
      const lower = Math.atan2(point.z-thighLength*Math.sin(upper), down-thighLength*Math.cos(upper));
      hip.rotation.set(thighRest-upper,0,Math.atan2(point.x,-point.y),'ZXY');
      knee.rotation.x = shinRest-lower-hip.rotation.x;
      knee.getWorldQuaternion(inverse);
      boot.quaternion.copy(inverse.invert().multiply(orientation));
    }
  };
}
