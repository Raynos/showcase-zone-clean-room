import { Vector3, type Bone } from 'three';
import type { Rig } from './common';

/** The three cast outrigger legs have a single hinge each, not a knee.
 * Find where the leading edge of each rubber pad touches the slab. */
export function tripod(rig: Rig, body: Bone, legs: Bone[], ground?: (x:number,z:number) => number) {
  const axes = [Math.PI, Math.PI/3, -Math.PI/3].map(yaw =>
    new Vector3(Math.cos(yaw),0,-Math.sin(yaw)));
  const point = new Vector3();
  return (back: number, left: number, right: number, folded = false) => {
    body.updateWorldMatrix(true,false);
    const m = body.matrixWorld.elements, root = rig.root.position;
    for (let i=0; i<3; i++) {
      const leg = legs[i], axis = axes[i], step = i === 0 ? back : i === 1 ? left : right;
      if (folded) { leg.quaternion.setFromAxisAngle(axis,step); continue; }
      const hip = point.copy(leg.position).applyMatrix4(body.matrixWorld).y;
      const lateral = m[1]*axis.x + m[9]*axis.z, radial = m[9]*axis.x - m[1]*axis.z;
      const pad = point.set(-axis.z*.98,-1.502,axis.x*.98).add(leg.position).applyMatrix4(body.matrixWorld);
      const floor = ground?.(pad.x,pad.z) ?? root.y;
      const gap = hip-floor - Math.max(0,-step)*rig.scale*.7;
      let lo = -1.4, hi = .43;
      for (let j=0; j<10; j++) {
        const a = (lo+hi)*.5, s = Math.sin(a), c = Math.cos(a);
        const along = radial*c - m[5]*s;
        const height = gap - 1.502*(m[5]*c + radial*s) + .98*along
          - .27*Math.sqrt(lateral*lateral+along*along);
        if (height > 0) lo = a; else hi = a;
      }
      leg.quaternion.setFromAxisAngle(axis,lo);
    }
  };
}

const upper = Math.hypot(.42,.32), rest = Math.atan2(.32,.42);
const acos = (x:number) => Math.acos(Math.max(-1,Math.min(1,x)));

/** The Riveter's feet are welded to the shins. Solve for the loaded edge
 * of the plate, allowing it to roll from heel to toe through the stride. */
export function gunWalker(rig: Rig, base: Bone, legs: {th: Bone; sh: Bone}[], ground?: (x:number,z:number) => number) {
  const target = new Vector3();
  return (stride: number, lift: number) => {
    const root = rig.root, yaw = root.rotation.y;
    const c = Math.cos(yaw), s = Math.sin(yaw), size = rig.scale;
    for (let i=0; i<2; i++) {
      const {th,sh} = legs[i], sign = i ? -1 : 1;
      const x = sign*.50, z = sign*stride;
      target.set(root.position.x+(x*c+z*s)*size,0,root.position.z+(z*c-x*s)*size);
      target.y = (ground?.(target.x,target.z) ?? root.position.y) + (.005+Math.max(0,sign*lift))*size;
      base.worldToLocal(target).sub(th.position);
      const roll = Math.atan2(target.x,-target.y);
      const down = Math.hypot(target.x,target.y);
      // Solve for a flat shoe first. If it rocks, pin the appropriate edge.
      for (let pass=0; pass<2; pass++) {
        const edge = pass === 0 ? .38 : th.rotation.x + sh.rotation.x + base.rotation.x > 0 ? .77 : .13;
        const lower = Math.hypot(.60,edge), forward = target.z+edge-.32;
        const length = Math.max(.01,Math.hypot(down,forward));
        const alpha = acos((upper*upper+length*length-lower*lower)/(2*upper*length))-Math.atan2(forward,down);
        const beta = Math.atan2(-forward-upper*Math.sin(alpha),down-upper*Math.cos(alpha));
        th.rotation.set(alpha-rest,0,roll,'ZXY');
        sh.rotation.x = beta+Math.atan2(edge,.60)-th.rotation.x;
      }
    }
  };
}
