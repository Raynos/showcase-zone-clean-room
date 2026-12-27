import { Matrix4, Quaternion, Sphere, Vector3 } from 'three';
import type { RobotLook, RobotRig } from './types';
import { Rig, bump, ss } from './common';

const TAU = 2*Math.PI;
const shoulder = new Vector3(), down = new Vector3(0,-1,0);
const axis = new Vector3(1,0,0), up = new Vector3(0,1,0), heading = new Quaternion(), cancel = new Matrix4();
const zero = new Vector3(), unit = new Vector3(1,1,1);
const mix = (a: number,b: number,t: number) => a+(b-a)*t;
const acos = (x: number) => Math.acos(Math.min(1,Math.max(-1,x)));

/**
 * The two shoes bear against the underside of the front beam in galleryBraces
 * (y 16.6, z -3.7). Screen left is the machine's right, the telescopic ram.
 * The second arm keeps supporting the beam throughout the first ram's slip.
 * Each piece has a flat bind, so solve the links directly in machine space.
 */
export function makeTitan(look: RobotLook): RobotRig {
  const rig = new Rig('titan',look,15,4.2);
  const b = rig.useModel('titan');
  b.root.matrixAutoUpdate = false;
  rig.inner.traverse(o => {
    if ('isSkinnedMesh' in o) Object.assign(o,{boundingSphere:new Sphere(new Vector3(0,8,0),21)});
  });
  rig.socket('core',b.chest,0,2.25,.3);
  rig.socket('weak',b.chest,0,2.25,1.1);
  rig.socket('muzzle',b.chest,0,2.25,1.6);
  rig.socket('head',b.head,0,3.6,0);
  rig.socket('mouth',b.head,0,.3,1.4);
  rig.socket('handL',b.foreL,0,-3.2,0);
  rig.socket('handR',b.shoeR,0,-.98,0);
  rig.socket('footL',b.shinL,0,-3.6,.4);
  rig.socket('footR',b.shinR,0,-3.6,.4);

  const arms = [
    { ram:true, side:-1, upper:b.upperR, fore:b.foreR },
    { ram:false, side:1, upper:b.upperL, fore:b.foreL },
  ];
  const stroke = 1.25;
  let first = true, left = 0, right = 0, slip = 0;
  let casingLeft = 0, casingRight = 0;
  function support(swing: number, strike: number, rest: number) {
    for (const { ram,side,upper,fore } of arms) {
      shoulder.set(side*4.15,3.3,0).applyQuaternion(b.chest.quaternion).add(b.chest.position);
      upper.position.copy(shoulder);

      // Two-link closure. The signal hammer can rock level on a separate
      // wrist pin. The broad fixed hammer bears on the lip of its wear ring.
      const length = ram ? 2.22 + stroke : Math.hypot(4.26,1.28);
      const y = (ram ? 14.56 : 16.52) - shoulder.y;
      const z = -3.70 - shoulder.z;
      const d = Math.hypot(y,z), bearing = Math.PI + Math.atan2(z,y);
      const elbow = acos((9+d*d-length*length)/(6*d));
      const wrist = acos((length*length+d*d-9)/(2*d*length));
      const drop = ram ? 0 : ss(.20,.91,right);
      const open = Math.max(drop,ram ? swing : 0);
      const travel = Math.sin(open*Math.PI);
      const tired = .17*rest;
      // Carry the hammer clear of the cheek, over centre, then let the
      // moving shoe pull down the plunger. The slack arms cannot strike.
      // Fold the elbow first so the outer lip leaves the underside of
      // the girder before the wrist rotates through the forward arc.
      const swingArm = 1-(1-open)**1.75;
      const swingHand = ss(.14,.95,open);
      const arm = mix(bearing+elbow,TAU-.18-tired,swingArm) - (ram ? .30*strike : 0);
      const hand = mix(bearing-wrist-(ram ? 0 : Math.atan2(1.28,4.26)),TAU-.06+tired,swingHand) - (ram ? .17*strike : 0);
      upper.rotation.set(arm,0,side*(.45*travel+.105*open));
      fore.position.copy(down).multiplyScalar(3).applyQuaternion(upper.quaternion).add(shoulder);
      fore.rotation.set(hand,0,side*(.31*travel+.045*open));
      if (ram) {
        // Both contact normals are vertical, with opposite signs. Interpolate
        // the absolute shoe angle so it never spins through its own barrel.
        b.shoeR.quaternion.copy(fore.quaternion).invert().multiply(heading.setFromAxisAngle(axis,mix(Math.PI,TAU,swingHand)));
        const gap = fore.position.y-2.04-.008;
        const extension = gap / Math.max(.35,Math.cos(hand)*Math.cos(fore.rotation.z))-2.22;
        const reach = mix(stroke*(1-ss(0,.32,open)),Math.min(3.08,Math.max(0,extension)),strike);
        b.slideR.position.y = -1.91-reach*.5;
        b.pistonR.position.y = -2.22-reach;
      }
    }
  }

  // Keep each plate on its runners until the jack has seated, then shed it.
  function casing(plate: typeof b.chest, release: number, direction: number) {
    const u = ss(.29,1,release);
    plate.position.copy(b.chest.position);
    plate.quaternion.copy(b.chest.quaternion);
    plate.position.z += direction*3.9*u;
    plate.position.y += .28*Math.sin(Math.PI*u)-9*u*u;
    plate.rotation.x += direction*1.16*u;
    plate.scale.setScalar(Math.max(.0001,1-ss(.68,1,u)));
  }
  rig.slump = k => {
    b.head.rotation.x += .44*k;
    b.jaw.position.set(0,.25,-.9).applyQuaternion(b.head.quaternion).add(b.head.position);
    b.jaw.rotation.x += .63*k;
  };
  rig.animate = (dt,p) => {
    // The arena drives a generic lean and squash on the mob. Cancel those
    // above the anchors. The actual yielding parts are the knees and spine.
    const root = rig.root;
    const uniform = root.scale.x === root.scale.y && root.scale.y === root.scale.z;
    cancel.compose(zero,root.quaternion,uniform ? unit : root.scale).invert();
    b.root.matrix.compose(zero,heading.setFromAxisAngle(up,root.rotation.y),unit).premultiply(cancel);
    b.root.matrixWorldNeedsUpdate = true;

    const ph = p.phase ?? 1, a = p.action, t = p.t, tm = p.time;
    const death = a === 'death', wind = a === 'windup';
    const jacks = p.jacks ?? 0;
    const ram = ph === 1 && !jacks && (p.cue === 'slam' || p.plantedFist);
    const driving = ram && (a === 'attack' || p.plantedFist);
    const load = wind ? ss(0,.55,t) : 0;
    const rain = p.cue === 'rain' && (wind || a === 'recover');
    const vent = ph === 3 && p.cue === 'slam';
    const br = Math.sin(tm*(.86+.19*ph));
    const hit = rig.impact;

    // The jack needs a third of a second to reach the beam. Let the
    // arm go slack as it seats, even when the casing has plenty of HP.
    // The casing and furnace still follow the two damage thresholds.
    left = ph < 2 && jacks < 1 && !death ? 0 : first ? 1 : Math.min(1,left+dt/1.54);
    right = ph < 3 && jacks < 2 && !death ? 0 : first ? 1 : Math.min(1,right+dt/1.82);
    casingLeft = ph < 2 && !death ? 0 : first ? 1 : Math.min(1,casingLeft+dt/1.54);
    casingRight = ph < 3 && !death ? 0 : first ? 1 : Math.min(1,casingRight+dt/1.82);
    first = false;
    const swing = driving ? 1 : ram && wind ? .24*load+.76*ss(.43,.94,t) : 0;
    // Take up the slack slowly on recovery. Don't re-raise a freed arm.
    slip = left > 0 ? slip : Math.max(swing,slip-dt*.95);
    const released = ss(.22,.91,left);
    const swingL = mix(slip,1,released);
    const drive = driving ? 1 : ram && wind ? ss(.65,.99,t) : 0;
    const strike = drive || (!wind && slip > .8 ? ss(.8,1,slip)*(1-released) : 0);
    const rest = death ? ss(.24,.84,t) : 0;
    const give = death ? bump(t,.53,.66,.77) + .36*bump(t,.76,.81,.9) : 0;
    const fatigue = ss(.22,.91,right);
    const { strain, pulse, lift } = rig.blend({
      strain: a === 'roar' ? .8 : a === 'recover' ? .37 : load,
      pulse: wind && !ram ? ss(.76,1,t) : 0,
      lift: rain ? 1 : 0,
    },dt,wind ? 14 : 6);

    // The deck rollers never walk. Flex the thigh around its fixed knee.
    const bend = .19+.016*br + .14*released+.14*fatigue + .09*strain
      + .49*strike + .14*pulse + .084*hit.compress + .85*rest + .11*give;
    const hipY = 3.605+2.7*Math.cos(bend), hipZ = -2.7*Math.sin(bend);
    b.pelvis.position.set(0,hipY,hipZ);
    b.thighR.position.set(-1.6,hipY,hipZ); b.thighL.position.set(1.6,hipY,hipZ);
    b.thighR.rotation.x = b.thighL.rotation.x = -bend;
    b.shinR.position.set(-1.6,3.605,0); b.shinL.position.set(1.6,3.605,0);
    const lean = .105+.013*br+.13*fatigue+.26*strike+.55*rest+.084*give
      + .13*pulse-.066*hit.spring - .11*lift;
    b.chest.position.set(0,hipY+1.3,hipZ);
    b.chest.rotation.set(lean,.08*hit.snap,.165*strike-.038*released*(1-fatigue)-.047*hit.snap);
    b.head.position.set(0,4.25,.3).applyQuaternion(b.chest.quaternion).add(b.chest.position);
    b.head.rotation.set(lean+.14-.31*p.aimPitch+.16*hit.compress+.53*rest-.34*lift,
      (p.aimYaw*.49+.08*Math.sin(tm*.39))*(1-rest)-hit.snap*.28,.15*rest);
    b.jaw.position.set(0,.25,-.9).applyQuaternion(b.head.quaternion).add(b.head.position);
    b.jaw.quaternion.copy(b.head.quaternion);
    b.jaw.rotation.x += .025+.28*strain+.17*hit.spring+.15*rest+(vent ? .32*load : 0);

    support(swingL,strike,rest);
    b.plantGlass.scale.setScalar(ph === 1 && p.plantedFist ? 1 : .0001);
    casing(b.shellA,casingLeft,1); casing(b.shellB,casingRight,-1);
    const furnace = ss(.31,.81,casingRight), cold = death ? ss(.43,.85,t) : 0;
    for (const part of [b.seams,b.furnace]) {
      part.position.copy(b.chest.position); part.quaternion.copy(b.chest.quaternion);
      const hot = part === b.seams ? released : furnace*(1+.035*br+.11*load);
      part.scale.setScalar(Math.max(.0001,hot*(1-cold)));
    }
    const last = death ? bump(t,.36,.46,.56)+.45*bump(t,.63,.71,.78) : 0;
    rig.mat.emitMul.value = (1+.12*br+2*p.charge+.45*furnace+.66*strain)*(1-cold)+last*1.4;
    rig.mat.rim.value.set(.61+.39*released,.81-.37*released,.91-.78*released,.09+.07*furnace);
  };
  return rig;
}
