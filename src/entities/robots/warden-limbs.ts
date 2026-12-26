import { Quaternion, Vector3, type Bone } from 'three';
import type { Rig } from './common';

/** Place each sole on the hall floor and fold the two links about their cast axles. */
export function wardenLegs(rig: Rig, bones: Record<string, Bone>) {
  const limbs = ['L', 'R'].map(side => ({
    sign: side === 'L' ? 1 : -1, hip: bones['leg'+side], knee: bones['knee'+side], boot: bones['boot'+side],
  }));
  const ankle = new Vector3(), up = new Vector3(0,1,0), heading = new Quaternion(), inverse = new Quaternion();
  const thigh = Math.hypot(.56,.03), shin = Math.hypot(.42,.03);
  const upperRest = Math.atan2(.03,.56), lowerRest = Math.atan2(-.03,.42);
  return (strides: readonly number[], lifts: readonly number[], planted: boolean) => {
    const root = rig.root, size = rig.scale, yaw = root.rotation.y;
    heading.setFromAxisAngle(up,yaw);
    bones.hips.updateWorldMatrix(true,false);
    for (const [i,{sign,hip,knee,boot}] of limbs.entries()) {
      if (!planted) {
        hip.rotation.set(-strides[i],0,0); knee.rotation.x = .12; boot.rotation.set(-.12,0,0);
        continue;
      }
      ankle.set(sign*.52,.185+lifts[i],strides[i]).multiplyScalar(size).applyQuaternion(heading).add(root.position);
      bones.hips.worldToLocal(ankle).sub(hip.position);
      const down = Math.hypot(ankle.x,ankle.y), distance = Math.max(.001,Math.hypot(down,ankle.z));
      const cosHip = (thigh*thigh + distance*distance - shin*shin)/(2*thigh*distance);
      const upper = Math.atan2(ankle.z,down) + Math.acos(Math.min(1,Math.max(-1,cosHip)));
      const lower = Math.atan2(ankle.z-thigh*Math.sin(upper), down-thigh*Math.cos(upper));
      hip.rotation.set(upperRest-upper,0,Math.atan2(ankle.x,-ankle.y),'ZXY');
      knee.rotation.x = lowerRest-lower-hip.rotation.x;
      knee.getWorldQuaternion(inverse);
      boot.quaternion.copy(inverse.invert()).multiply(heading);
    }
  };
}

/** Stroke the ram down its guides. The four steel pads define its bearing surface. */
export function wardenRam(rig: Rig, fist: Bone, sleeve: Bone, hammer: Bone) {
  const pad = new Vector3(), up = new Vector3(0,1,0), square = new Quaternion(), parent = new Quaternion();
  return (extension: number, contact: number, live: boolean) => {
    fist.position.y = -.90 - extension*.45;
    hammer.quaternion.identity();
    if (live) {
      fist.updateWorldMatrix(true,false);
      if (contact > 0) {
        square.setFromAxisAngle(up,rig.root.rotation.y);
        fist.getWorldQuaternion(parent);
        hammer.quaternion.slerp(parent.invert().multiply(square),Math.min(1,contact));
      }
      hammer.updateWorldMatrix(false,false);
      const vertical = fist.parent!.matrixWorld.elements[5];
      if (vertical > .25) {
        let gap = Infinity;
        for (const x of [-.17,.17]) for (const z of [-.17,.17]) {
          pad.set(x,-.595,z).applyMatrix4(hammer.matrixWorld);
          gap = Math.min(gap,pad.y-rig.root.position.y);
        }
        const stroke = (gap-.005*rig.scale)/vertical;
        fist.position.y -= Math.max(-.38,Math.min(.87,stroke < 0 ? stroke : stroke*contact));
      }
    }
    sleeve.position.y = -1.025 - (-.90-fist.position.y)*.5;
  };
}
