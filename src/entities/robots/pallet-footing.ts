import { Matrix4, Quaternion, Vector3, type Bone } from 'three';
import { Rig, rotAbout } from './common';

/** Support the crawler on the two contact runs. Each bogie rocks about its own axle. */
export function palletFooting(rig: Rig, bones: Record<string, Bone>, size: number, groundAt?: (x: number, z: number) => number) {
  const { bed, truck, bogieL, bogieR, forks } = bones;
  const zero = new Vector3(), up = new Vector3(0, 1, 0), point = new Vector3();
  const scale = new Vector3(size, size, size), heading = new Quaternion(), inverse = new Matrix4();
  const gauge = .71, rear = -.74, front = -.29, centre = (rear + front) * .5;
  bed.matrixAutoUpdate = false;

  function support(bodyPitch: number, bodyRoll: number, heave: number, overturn: boolean) {
    const root = rig.root, yaw = root.rotation.y, metres = size * rig.scale;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const datum = groundAt?.(root.position.x, root.position.z) ?? 0;
    const sample = (x: number, z: number) => groundAt
      ? (groundAt(root.position.x + (cos*x + sin*z)*metres, root.position.z + (cos*z - sin*x)*metres) - datum) / metres
      : 0;
    const lf = sample(gauge, front), lr = sample(gauge, rear);
    const rf = sample(-gauge, front), rr = sample(-gauge, rear);
    const leftY = (lf+lr)*.5, rightY = (rf+rr)*.5;
    const roll = Math.atan2(leftY - rightY, 2*gauge);
    const leftPitch = Math.atan2(lr-lf, front-rear), rightPitch = Math.atan2(rr-rf, front-rear);

    // The mob's generic lean/squash is applied to its root. Keep the actual
    // chain pitches rigid and let this suspension take the load instead.
    inverse.compose(zero, root.quaternion, root.scale).invert();
    bed.matrix.compose(zero, heading.setFromAxisAngle(up, yaw), scale).premultiply(inverse);
    bed.matrixWorldNeedsUpdate = true;
    bogieL.rotation.set(leftPitch, 0, roll);
    bogieR.rotation.set(rightPitch, 0, roll);
    rotAbout(bogieL, gauge, 0, centre, 0, leftY, 0);
    rotAbout(bogieR, -gauge, 0, centre, 0, rightY, 0);
    truck.rotation.set((leftPitch + rightPitch)*.5 + bodyPitch, 0, roll + bodyRoll);
    rotAbout(truck, 0, .32, centre, 0, (leftY+rightY)*.5 + heave, 0);

    if (overturn) {
      // The wreck and its tracks tip as one assembly.
      for (const bogie of [bogieL, bogieR]) {
        bogie.quaternion.copy(truck.quaternion);
        bogie.position.copy(truck.position);
      }
    }
  }

  function clearForks() {
    forks.updateWorldMatrix(true, false);
    let raise = 0;
    for (const x of [-.4, .4]) {
      // The roller projects below the folded heel. On a crown, either toe may
      // meet the rising grade first, but both tines share one carriage.
      for (const [y,z] of forkContacts) {
        point.set(x,y,z).applyMatrix4(forks.matrixWorld);
        const floor = groundAt?.(point.x,point.z) ?? rig.root.position.y;
        raise = Math.max(raise, floor + .018 * rig.scale - point.y);
      }
    }
    forks.position.y += raise / Math.max(.1, truck.matrixWorld.elements[5]);
  }
  return { support, clearForks };
}

const forkContacts = [[-.025,.20],[-.071,.848],[-.022,1.43]] as const;
