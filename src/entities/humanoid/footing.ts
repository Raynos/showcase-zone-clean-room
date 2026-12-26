import * as THREE from 'three';
import { SK, freeTravel, stanceFraction, type Pose } from './anim';
import type { HumanPose } from './types';

const up = new THREE.Vector3(0,1,0);
const point = new THREE.Vector3(), normal = new THREE.Vector3(), along = new THREE.Vector3();
const endNormal = new THREE.Vector3(), inverse = new THREE.Matrix4();
const soleDepth = SK.ankle - .006; // bottom of the stacked leather sole in rook.py
const toeZ = .243, heelZ = -.096;
const turn = new THREE.Quaternion(), foot = new THREE.Quaternion();
// Each heading comes from atan2, so the difference needs at most one wrap.
const angle = (x: number) => x > Math.PI ? x - 2*Math.PI : x < -Math.PI ? x + 2*Math.PI : x;

class Plant {
  at = new THREE.Vector3();
  yaw = 0;
  planted = false;
  step = 0;
  offset = new THREE.Vector3();
  rotation = 0;
  reachBias = 0;
  surface = new THREE.Vector3();
  level = 0;
}

/** Fit the planted boot to the walkable collider without changing the saved animation pose. */
export class GroundedFeet {
  lift = [0,0];
  tilt = [new THREE.Quaternion(),new THREE.Quaternion()];
  offset = [new THREE.Vector3(),new THREE.Vector3()];
  private plants = [new Plant(),new Plant()];
  private standing = false;
  private stepping = -1;
  private normals = [up.clone(),up.clone()];

  update(body: THREE.Object3D, pose: Pose, motion: HumanPose, dt: number, phase = 0) {
    const query = motion.floorAt;
    const visible = 1 - (motion.fp ?? 0);
    if (!query || visible < .01 || motion.locomotion !== 'ground') {
      this.stepping = -1;
      this.standing = false;
      for (let s=0; s<2; s++) {
        this.lift[s]=0;
        this.offset[s].setScalar(0);
        this.plants[s].planted = false;
        this.plants[s].offset.setScalar(0);
        this.plants[s].rotation = 0;
        this.plants[s].reachBias = 0;
        this.plants[s].surface.y = 0;
        this.normals[s].copy(up);
        this.tilt[s].identity();
      }
      return;
    }

    body.updateWorldMatrix(true,false);
    inverse.copy(body.matrixWorld).invert();
    const scale = body.scale.y;
    const world = body.matrixWorld;
    const yaw = Math.atan2(world.elements[8],world.elements[10]);
    const free = (motion.lunge ?? 0) < .02 && (motion.pivot ?? 0) < .02 &&
      (!motion.action || !/^(sword|spear|stagger)/.test(motion.action));
    const travel = free && freeTravel(motion);
    const standing = motion.speed <= (travel ? .15 : .32) && free;
    if (!standing) this.stepping = -1;
    const canStartStep = this.stepping < 0;
    const duty = travel ? 0 : stanceFraction(motion.speed);
    for (let s=0; s<2; s++) {
      const ankle = pose.footPos[s], plant = this.plants[s], offset = this.offset[s];
      const contact = visible * (1-THREE.MathUtils.smoothstep(ankle.y-SK.ankle,.012,travel ? .215 : .235));
      // Use the actual support targets through a start, coast or stop. Instantaneous
      // capsule speed can be zero for a frame while the other boot is still swinging.
      const support = travel ? ankle.y <= SK.ankle+.001 : standing || (phase+s*.5)%1<duty;
      const planted = free && contact>.96 && support;
      // Land nearer the hip on a descent and further ahead on a climb.
      // The approaching boot has already sampled the grade. Probe at the
      // adjusted reach so the heel finds its own triangle over a crest.
      const tuck = travel && !standing && !plant.planted && ankle.z > .08
        ? plant.reachBias * contact * THREE.MathUtils.smoothstep(ankle.z,.08,.25) : 0;
      if (planted) {
        point.copy(ankle);
        point.z -= tuck;
        point.applyMatrix4(world);
        const distance = Math.hypot(point.x-plant.at.x,point.z-plant.at.z);
        const delta = angle(plant.yaw-yaw);
        // Keep one support foot still through a turn. A teleport or
        // explicit pose change invalidates the old world-space mark.
        if (!plant.planted || (!travel && this.standing !== standing) || distance>(travel ? .46 : .33) || Math.abs(delta)>1.64) {
          plant.at.copy(point);
          plant.yaw = yaw;
          plant.surface.y = 0;
          if (this.stepping===s) this.stepping=-1;
        } else if (standing && canStartStep && this.stepping<0 && (Math.abs(delta)>.31 || distance>.065)
          && (!travel || pose.footPos[1-s].y <= SK.ankle+.015)) {
          this.stepping=s;
          plant.step=0;
        }
        let lock = 1;
        if (this.stepping===s) {
          plant.step = Math.min(1,plant.step+dt/.155);
          lock = 1-THREE.MathUtils.smoothstep(plant.step,0,1);
          if (plant.step===1) {
            plant.at.copy(point);
            plant.yaw=yaw;
            this.stepping=-1;
          }
        }
        plant.offset.copy(plant.at).applyMatrix4(inverse).sub(ankle);
        plant.offset.y=0;
        plant.offset.multiplyScalar(lock);
        plant.rotation=angle(plant.yaw-yaw)*lock;
      } else {
        const ease = Math.exp(-dt*26);
        plant.offset.multiplyScalar(ease);
        plant.rotation*=ease;
      }
      plant.planted=planted;
      offset.copy(plant.offset).multiplyScalar(visible);
      if (!planted) offset.z -= tuck;
      const turning = plant.rotation !== 0;
      if (turning) {
        turn.setFromAxisAngle(up,plant.rotation*visible);
        foot.copy(turn).multiply(pose.footQ[s]);
      }
      along.set(0,0,1).applyQuaternion(turning ? foot : pose.footQ[s]);
      // Roll over the heel and then the toe. Pivoting at the ankle
      // alone drives the toe under the ground at push-off.
      const pivot = along.y < 0 ? toeZ : heelZ;
      const sin = -along.y, cos = Math.sqrt(Math.max(0,1-sin*sin));
      const rise = pivot*sin + soleDepth*(cos-1);
      const advance = pivot*(1-cos) + soleDepth*sin;
      along.y=0;
      along.normalize();
      const ax = along.x, az = along.z;
      offset.addScaledVector(along,advance*contact);
      let lift=0;
      point.copy(ankle).add(offset).applyMatrix4(world);
      normal.copy(up);
      let height: number | null = null;
      const plane = plant.surface;
      const rolling = travel && contact>.9 && sin>.025 && motion.speed>=1.4 && plane.y>.35 && plane.y<.99999;
      if (rolling) {
        // As the heel rises over a crest, sample the actual toe instead
        // of extending a different triangle from beneath the ankle.
        // The boot keeps the cross slope it took on when it planted.
        along.transformDirection(world);
        const depth = soleDepth + toeZ*plane.dot(along)/(1+plane.y);
        const x = scale*((toeZ-advance)*along.x - plane.x*depth);
        const z = scale*((toeZ-advance)*along.z - plane.z*depth);
        height = query(point.x+x,point.z+z,endNormal);
        if (height !== null) {
          // Keep the heel clear until the pitch can bridge both triangles.
          const heel = (plant.level - plane.x*point.x - plane.z*point.z)/plane.y;
          height = Math.max(heel - scale*(toeZ-heelZ)*sin/plane.y, height + (plane.x*x + plane.z*z)/plane.y);
          normal.copy(plane);
        }
      } else if (contact>0) height = query(point.x,point.z,normal);
      if (height !== null && normal.y>.35) {
        if (contact>.7 && motion.speed<1.4 && (!travel || planted)) {
          // A stationary foot can straddle two terrain triangles. The heel and
          // toe supply the fore-aft slope, while the ankle retains the cross slope.
          along.transformDirection(world);
          const heel = query(point.x+heelZ*scale*along.x,point.z+heelZ*scale*along.z,endNormal);
          const toe = query(point.x+toeZ*scale*along.x,point.z+toeZ*scale*along.z,endNormal);
          if (heel !== null && toe !== null && Math.abs(toe-heel)<.23*scale) {
            const slope = (toe-heel)/((toeZ-heelZ)*scale);
            const adjustment = slope + normal.dot(along)/normal.y;
            normal.divideScalar(normal.y).addScaledVector(along,-adjustment).normalize();
            // Where heel and toe straddle a hollow the leather has a
            // little give. Preserve the centre height on a flat plane.
            height=Math.max(height,heel-heelZ*scale*slope-(travel && standing ? .002*scale : 0));
          }
        }
        if (!rolling) {
          if (travel && planted) {
            plane.copy(normal);
            plant.level = normal.x*point.x + normal.y*height + normal.z*point.z;
          } else plane.y = 0;
        }
        point.y = height + (soleDepth+rise)*scale/normal.y;
        point.applyMatrix4(inverse);
        normal.transformDirection(inverse);
        if (travel && normal.y < .99999) {
          // Rotate the ankle's roll arc into the tangent plane as well as
          // the boot. Otherwise the toe creeps downhill during push-off.
          const arc = (rise - advance*(ax*normal.x + az*normal.z)/(1+normal.y))*contact;
          offset.x += normal.x*arc;
          offset.z += normal.z*arc;
          point.y -= arc*(1-normal.y*normal.y)/normal.y;
        }
        // A fall snapshot can leave the ankle below its rest height on impact.
        const base = travel ? Math.min(ankle.y,SK.ankle) : SK.ankle;
        // Apply the reach limit to the ground correction. Rolling onto the
        // toe still needs its full rise on the uphill side of a long stride.
        const reach = THREE.MathUtils.clamp(point.y-base,-.30,travel ? .30+rise : .30);
        lift=reach*contact;
        // At low frame rates the heel can fold through most of the
        // contact envelope in one frame. Retain enough clearance for
        // the trailing toe to leave higher ground on a steep descent.
        if (travel && ankle.z<-.15 && normal.z>.15 && !planted) {
          lift=Math.max(lift,reach-.45*(ankle.y-SK.ankle));
        }
        // The lower boot on a traverse can be below the pelvis even
        // when facing uphill. Extend only as far as its height permits.
        const uphill = THREE.MathUtils.clamp(point.y,0,.10);
        plant.reachBias = THREE.MathUtils.clamp(normal.z*.40,-uphill,.144);
        normal.lerp(up,1-contact).normalize();
      } else {
        normal.copy(up);
        plane.y = 0;
        plant.reachBias = 0;
      }
      if (this.stepping===s) lift += .052*Math.sin(Math.PI*plant.step);
      const previous = this.lift[s];
      // A planted boot must cover a full frame of terrain travel even
      // at low frame rates. Ease the free leg as its support fades.
      const follow = (travel && planted) || (contact>.94 && lift>=previous-.105) ? 1 : 1-Math.exp(-dt*38);
      this.lift[s]+=(lift-previous)*follow;
      // The ankle query fades as the heel folds up, even if the trailing
      // toe is still over higher ground. Release that clearance gradually.
      if (travel && !planted && ankle.z < 0 && previous > .09) {
        this.lift[s] = Math.max(this.lift[s], Math.min(.64-ankle.y,previous-3*dt));
      }
      this.normals[s].lerp(normal,follow).normalize();
      this.tilt[s].setFromUnitVectors(up,this.normals[s]);
      if (turning) this.tilt[s].multiply(turn);
    }
    this.standing=standing;
  }
}
