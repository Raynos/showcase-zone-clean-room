import { Euler, Quaternion, Vector3, type Bone } from 'three';
import type { Rig } from './common';

const thigh = Math.hypot(.45,.12), shin = Math.hypot(.385,.14);
const thighAngle = Math.atan2(-.12,.45), shinAngle = Math.atan2(.14,.385);
const acos = (x: number) => Math.acos(Math.max(-1,Math.min(1,x)));

/** Place both hinged soles on the grade while keeping the thigh connected to its journal. */
export function welderFeet(rig: Rig, bones: Record<string,Bone>, groundAt?: (x: number,z: number) => number) {
  const ankle = new Vector3(), offset = new Vector3(), orientation = new Quaternion(), parent = new Quaternion();
  const slope = new Euler(0,0,0,'YXZ');
  return function plant(leg: Bone, knee: Bone, shoe: Bone, lift: number) {
    const root = rig.root, size = rig.scale, yaw = root.rotation.y;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    // Preserve the forward reach of the authored gait and its lateral stance.
    shoe.getWorldPosition(ankle);
    const datum = groundAt?.(root.position.x,root.position.z) ?? 0;
    const sample = (x: number,z: number) => groundAt
      ? groundAt(ankle.x+(cos*x+sin*z)*size,ankle.z+(cos*z-sin*x)*size)-datum+root.position.y
      : root.position.y;
    const front = sample(0,.32), back = sample(0,-.12);
    const left = sample(-.14,.10), right = sample(.14,.10);
    slope.set(-Math.atan2(front-back,.44*size),yaw,Math.atan2(right-left,.28*size),'YXZ');
    orientation.setFromEuler(slope);
    let ankleY = -Infinity;
    for (const x of [-.13,.13]) for (const z of [-.13,.33]) {
      offset.set(x,-.11,z).multiplyScalar(size).applyQuaternion(orientation);
      const floor = groundAt ? groundAt(ankle.x+offset.x,ankle.z+offset.z)-datum+root.position.y : root.position.y;
      ankleY = Math.max(ankleY,floor-offset.y);
    }
    ankle.y = ankleY + (lift+.003)*size;

    const hips = bones.hips;
    hips.worldToLocal(ankle).sub(leg.position);
    // Angles come from the two journal-to-journal lengths in the native model.
    const roll = Math.atan2(ankle.x,-ankle.y);
    const down = Math.hypot(ankle.x,ankle.y);
    const length = Math.max(.15,Math.min(thigh+shin-.0001,Math.hypot(down,ankle.z)));
    const bend = acos((length*length-thigh*thigh-shin*shin)/(2*thigh*shin));
    const hip = Math.atan2(-ankle.z,down)-Math.atan2(shin*Math.sin(bend),thigh+shin*Math.cos(bend));
    leg.rotation.set(hip-thighAngle,0,roll,'ZXY');
    knee.rotation.x = bend+thighAngle-shinAngle;
    knee.getWorldQuaternion(parent).invert();
    shoe.quaternion.copy(parent.multiply(orientation));
  };
}
