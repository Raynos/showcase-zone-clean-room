import { Euler, Matrix3, Matrix4, Quaternion, Vector3, type SkinnedMesh } from 'three';
import type { RobotKind } from './types';

// Re-form the optional castings in the exported bind pose. Every outfit has
// its own rigid vertices, including the far substitutes. All instances and
// both shadow ranges share these attributes. Do this once before the first
// draw, including when the first spawn happens to be a daytime machine.
const fitted = new WeakSet<object>();
const origin = new Vector3(), offset = new Vector3(), size = new Vector3();
const euler = new Euler(), turn = new Quaternion(), form = new Matrix4(), normal = new Matrix3();
const vertex = new Vector3(), axis = new Vector3();

function press(x: number, y: number, z: number, sx: number, sy: number, sz: number,
               rx = 0, ry = 0, rz = 0, dx = 0, dy = 0, dz = 0) {
  origin.set(x,y,z);
  offset.set(x+dx,y+dy,z+dz);
  turn.setFromEuler(euler.set(rx,ry,rz));
  form.compose(offset,turn,size.set(sx,sy,sz));
  vertex.sub(origin).applyMatrix4(form);
  axis.applyMatrix3(normal.getNormalMatrix(form)).normalize();
}

function shape(kind: RobotKind, part: string, slot: number) {
  const { x,y,z } = vertex, s = x > 0 ? 1 : -1;
  switch (kind) {
    case 'mite':
      // Night runners carry two swept luminous feelers behind the lid hinge.
      // The jaw light remains low, even with the loading tray fully raised.
      if (part === 'opt_night') {
        if (slot === 6) press(.272*s,.255,.17, 3.4,2.2,1.32, 1.04,-.56*s,0, -.03*s,.165,-.29);
        else press(0,.255,.262,1.26,1.55,1.9);
      }
      if (part === 'opt_elite_lid') press(0,.665,.02,1.52,1.76,1.23);
      if (part === 'opt_elite' && (slot === 4 || slot === 3))
        press(s*.17,.51,-.285,1.45,1.76,1.38,-.26,0,-s*.36);
      if (part === 'opt_nightElite' && slot === 0) press(-.31,.475,.44,1.6,1.56,1.42);
      break;
    case 'pallet':
      // Hooded headlamps nest against the upper ends of the hydraulic rams.
      if (part === 'opt_night') press(.53*s,.44,-.19,2.76,2.95,3.45,.10,0,0,-.042*s,.52,-.24);
      // Big Pallet has a pair of swept, ribbed deflectors over its chains.
      // Keep the rolled lower edge above the returning track shoes.
      if (part.startsWith('opt_elite_')) press(s*.71,.325,-.92,1.46,1.98,1.12,-.32,0,-.14*s,0,.012,-.03);
      break;
    case 'drone':
      // Four conical navigation lights become down-swept, outward canted skids.
      if (part === 'opt_night') {
        if (Math.abs(x) > .44) press(s*.52,2.16,Math.sign(z)*.52,1.52,9.2,1.24,.29,0,.48*s,0,.055);
        else if (slot !== 7) press(0,2.15,.37,1.63,1.38,1.32);
      }
      if (part === 'opt_elite') {
        if (Math.abs(x) < .16) press(0,2.37,-.08,1.62,2.58,1.45);
        else if (slot === 9) press(.40*s,2.13,.36,1.75,1.65,1.75,.89,0,0,0,.009);
      }
      break;
    case 'welder':
      // A single tall shoulder flood on a cast post. Leave room to lift the mask.
      if (part === 'opt_night' && x > .355) {
        if (y < 1.922 && x > .400 && x < .480 && z > .025 && z < .115)
          press(.44,1.85,.06,1.8,6,1.65,-.12,0,-.18);
        else press(.44,1.89,.08,1.82,1.89,1.52,.15,0,-.1,.045,.26,-.03);
      }
      if (part === 'opt_elite' && y > 1.4) press(.34*s,1.66,.03,1.55,1.58,1.24,0,0,.31*s);
      if (part === 'opt_nightElite_head') press(0,2.29,.2,1.15,1.48,1.12);
      break;
    case 'riveter':
      // Offset the two range lamps like the sights on a ship's bridge.
      if (part === 'opt_night' && Math.abs(x) < .77)
        press(.68*s,1.89,.22,1.42,s > 0 ? 3.32 : 1.98,1.52,0,0,-.28*s);
      if (part === 'opt_elite') {
        if (z > .39) press(.47*s,1.54,.58,1.44,1.53,1.21,0,.15*s);
        else if (z < -.4) press(.40*s,1.79,-.5,1.44,1.62,1.41,-.23,0,-s*.19);
      }
      if (part === 'opt_nightElite' && y > 1.8) press(.12,2.08,-.14,1.12,1.45,1.07,0,0,.18);
      break;
    case 'sentry':
      // A tuning fork outside the porcelain stack. Its ends rise above the
      // horn gap and its bases stay seated inside the top collar.
      if (part === 'opt_night_mast' && y > 2.65 && slot !== 7)
        press(.14*s,2.86,0,4.68,2.45,2.55,0,0,1.06*s);
      if (part === 'opt_elite_mast') {
        if (y > 3.32) press(0,3.36,0,1.63,2.04,1.63);
        else press(0,1.64,0,1.12,2.38,1.12);
      }
      break;
    case 'foreman':
      if (part === 'opt_elite') press(.66*s,2.53,0,1.38,1.62,1.08,0,0,.24*s);
      if (part === 'opt_night_head') press(0,3.45,.44,1.72,1.72,1.4);
      break;
    case 'warden':
      // The shin guard clears the toe even at full compression. Shorten
      // the casting from below, retaining the flange beneath the knee.
      if (part === 'kneeL' || part === 'kneeR') press(.52*s,.56,.03,1,.65,.74);
      if (part === 'opt_elite') press(.63*s,2.52,0,1.3,1.35,1.11,0,0,.18*s);
      if (part === 'opt_night') press(.72*s,2.89,.45,1.62,1.72,1.36,0,0,.72*s);
  }
}

export function fitShiftKit(kind: RobotKind, mesh: SkinnedMesh) {
  const {position, normal: normals, skinIndex, aSlot, aMRE} = mesh.geometry.attributes;
  if (kind === 'titan' || fitted.has(position)) return;
  const names = mesh.skeleton.bones.map(b => (b.name.startsWith('opt_') || (kind === 'warden' && b.name.startsWith('knee'))) ? b.name : '');
  for (let i = 0; i < position.count; i++) {
    const part = names[skinIndex.getX(i)];
    if (!part) continue;
    vertex.fromBufferAttribute(position,i);
    axis.fromBufferAttribute(normals,i);
    const slot = Math.round(aSlot.getX(i)) % 32;
    // The original running lamps now have a graphite foot and a glass tip.
    // Set the two ends separately so the reflector grades into the glass.
    if (part === 'opt_night' && ((kind === 'mite' && slot === 6 && vertex.z > 0)
      || (kind === 'drone' && Math.abs(vertex.x) > .44 && vertex.y > 2.145))) {
      aSlot.setX(i,aSlot.getX(i) + 4 - slot);
      aMRE.setXYZ(i,.58,.43,0);
    }
    shape(kind, part, slot);
    position.setXYZ(i,vertex.x,vertex.y,vertex.z);
    normals.setXYZ(i,axis.x,axis.y,axis.z);
  }
  position.needsUpdate = normals.needsUpdate = aSlot.needsUpdate = aMRE.needsUpdate = true;
  fitted.add(position);
}
