import * as THREE from 'three';
import { SK, type Pose } from './anim';
import type { HumanPose } from './types';

const up = new THREE.Vector3(0,1,0);
const point = new THREE.Vector3(), normal = new THREE.Vector3(), along = new THREE.Vector3();
const endNormal = new THREE.Vector3(), inverse = new THREE.Matrix4();
const soleDepth = SK.ankle - .006; // bottom of the stacked leather sole in rook.py

/** Fit the planted boot to the walkable collider without changing the saved animation pose. */
export class GroundedFeet {
  lift = [0,0];
  tilt = [new THREE.Quaternion(),new THREE.Quaternion()];
  private normals = [up.clone(),up.clone()];

  update(body: THREE.Object3D, pose: Pose, motion: HumanPose, dt: number) {
    const query = motion.floorAt;
    const visible = 1 - (motion.fp ?? 0);
    if (!query || visible < .01) {
      for (let s=0; s<2; s++) {
        this.lift[s]=0;
        this.normals[s].copy(up);
        this.tilt[s].identity();
      }
      return;
    }

    body.updateWorldMatrix(true,false);
    inverse.copy(body.matrixWorld).invert();
    const scale = body.scale.y;
    const follow = 1 - Math.exp(-dt*30);
    for (let s=0; s<2; s++) {
      const ankle = pose.footPos[s];
      const contact = visible * THREE.MathUtils.clamp(1-(ankle.y-SK.ankle)/.23,0,1);
      let lift=0;
      point.copy(ankle).applyMatrix4(body.matrixWorld);
      normal.copy(up);
      let height = contact > 0 ? query(point.x,point.z,normal) : null;
      if (height !== null) {
        if (contact>.7 && motion.speed<1.4) {
          // A stationary foot can straddle two terrain triangles. The heel and
          // toe supply the fore-aft slope, while the ankle retains the cross slope.
          along.set(0,0,1).applyQuaternion(pose.footQ[s]).transformDirection(body.matrixWorld);
          along.y=0;
          along.normalize();
          const heel = query(point.x-.075*scale*along.x,point.z-.075*scale*along.z,endNormal);
          const toe = query(point.x+.19*scale*along.x,point.z+.19*scale*along.z,endNormal);
          if (heel !== null && toe !== null && Math.abs(toe-heel)<.20*scale) {
            const slope = (toe-heel)/(.265*scale);
            const adjustment = slope + normal.dot(along)/normal.y;
            normal.divideScalar(normal.y).addScaledVector(along,-adjustment).normalize();
            height=Math.max(height,heel+.075*scale*slope);
          }
        }
        point.y = height + soleDepth*scale/normal.y;
        point.applyMatrix4(inverse);
        lift=THREE.MathUtils.clamp(point.y-SK.ankle,-.30,.30)*contact;
        normal.transformDirection(inverse).lerp(up,1-contact).normalize();
      }
      this.lift[s]+=(lift-this.lift[s])*follow;
      this.normals[s].lerp(normal,follow).normalize();
      this.tilt[s].setFromUnitVectors(up,this.normals[s]);
    }
  }
}
