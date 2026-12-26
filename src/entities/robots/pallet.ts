import { palletFooting } from './pallet-footing';
import { ramHoses } from './ramhoses';
import { Vector3 } from 'three';
import type { RobotLook, RobotRig } from './types';
import { Rig, bounceOut, bump, easeOutBack, recoil, ss } from './common';

const K = 1.18;
const trackRadius = 0.224, axleSpacing = 0.45;
const halfTurn = Math.PI * trackRadius, trackLength = 2 * (axleSpacing + halfTurn);

/** Shoe centre and tangent on the two straight runs and the pitch circles. */
function station(distance: number, out: Vector3) {
  const s = ((distance % trackLength) + trackLength) % trackLength;
  if (s < axleSpacing) return out.set(0.248 + trackRadius, -0.74 + s, 0);
  if (s < axleSpacing + halfTurn) {
    const a = (s - axleSpacing) / trackRadius;
    return out.set(0.248 + trackRadius * Math.cos(a), -0.29 + trackRadius * Math.sin(a), a);
  }
  const lower = s - axleSpacing - halfTurn;
  if (lower < axleSpacing) return out.set(0.248 - trackRadius, -0.29 - lower, Math.PI);
  const a = (lower - axleSpacing) / trackRadius;
  return out.set(0.248 - trackRadius * Math.cos(a), -0.74 - trackRadius * Math.sin(a), Math.PI + a);
}

/** Tracked freight crawler. The carriage jabs up close and stays down through a running charge. */
export function makePallet(look: RobotLook): RobotRig {
  const rig = new Rig('pallet', look, 1.5, 0.85);
  const v = look.variant;
  // body: art/robots/pallet.py. The bones are the parts this file has always animated.
  const look2 = v === 'normal' ? { body: 0xa3814d, body2: 0x51594e, glow: 0xe1bb83, glow2: 0xf29443 }
    : v === 'elite' ? { body: 0xa98b59, body2: 0x595b4e }
    : v === 'rare' ? { body: 0xd7d2bd, body2: 0x998d6f }
    : {};
  const b = rig.useModel('pallet', look2);
  const truck = b.truck, forks = b.forks, eye = b.eye, tiller = b.tiller;
  const armL = b.armL, armR = b.armR, beacon = b.beacon, flap = b.flap;
  // Each clevis is in truck space. Recompute the two ends after the carriage
  // raises or tips so the polished rods stay seated in both cylinder barrels.
  const ramUp = new Vector3(0, 1, 0), mount = new Vector3(), direction = new Vector3();
  const footing = palletFooting(rig, b, K, look.groundAt);
  const cylinders = [
    { side: 1, barrel: armL, rod: b.rodL, guide: b.guideL, slide: b.slideL, flex: ramHoses(b, armL, 1) },
    { side: -1, barrel: armR, rod: b.rodR, guide: b.guideR, slide: b.slideR, flex: ramHoses(b, armR, -1) },
  ];
  function poseRams() {
    for (const { side, barrel, rod, guide, slide, flex } of cylinders) {
      mount.set(side * 0.40, 0.189, 0.30).applyQuaternion(forks.quaternion).add(forks.position);
      direction.subVectors(mount, barrel.position);
      const reach = direction.length();
      direction.multiplyScalar(1 / Math.max(reach, 0.001));
      barrel.quaternion.setFromUnitVectors(ramUp, direction);
      rod.position.copy(mount);
      rod.quaternion.setFromUnitVectors(ramUp, direction.negate());
      rod.scale.y = Math.max(0.04, reach - 0.26);
      flex();
      mount.set(side*.245, .140, .27).applyQuaternion(forks.quaternion).add(forks.position);
      direction.subVectors(mount, guide.position);
      const span = direction.length();
      direction.normalize();
      guide.quaternion.setFromUnitVectors(ramUp, direction);
      slide.position.copy(mount);
      slide.quaternion.setFromUnitVectors(ramUp, direction.negate());
      slide.scale.y = Math.max(.04, span-.29);
    }
  }
  rig.socket('trackL', b.bogieL, .71, .002, -.515);
  rig.socket('trackR', b.bogieR, -.71, .002, -.515);
  rig.socket('core', truck, 0, 0.5, -0.4);
  rig.socket('head', eye, 0, 0.2, 0);
  rig.socket('muzzle', forks, 0, 0, 1.3);
  rig.socket('weak', truck, 0, 0.55, -0.88);   // the lit vent on the counterweight, at the back
  // broken: forks dropped and twisted, nose down on its front axle, engine flap hanging open, eye and tiller flopped
  rig.slump = (k, tm) => {
    truck.rotation.x += 0.1 * k; truck.rotation.z += 0.07 * k;
    forks.position.y = forks.position.y * (1 - k) + 0.02 * k; forks.rotation.x += 0.09 * k; forks.rotation.z += 0.13 * k;
    eye.rotation.x += 0.75 * k; eye.rotation.z += 0.35 * k;
    tiller.rotation.x += 0.16 * k; tiller.rotation.z += 0.09 * k;
    flap.rotation.x = flap.rotation.x * (1 - k) - (1.25 + Math.sin(tm * 2.7) * 0.06) * k;
    footing.clearForks();
    poseRams();
  };
  const point = new Vector3();
  const tracks = ['L','R'].map((side, i) => {
    const shoes = Object.keys(b).filter(name => name.startsWith('shoe' + side)).sort();
    return {
      gauge: i === 0 ? 0.71 : -0.71, travel: 0,
      drive: b['sprocket' + side], idler: b['idler' + side],
      shoes: shoes.map((name, index) => {
        const s = (index + 0.5) * trackLength / shoes.length;
        return { bone: b[name], s, angle: station(s, point).z };
      }),
    };
  });
  const previous = new Vector3();
  let previousYaw: number | undefined;
  function rollTracks() {
    const pos = rig.root.position, yaw = rig.root.rotation.y;
    const dx = pos.x - previous.x, dz = pos.z - previous.z;
    if (previousYaw !== undefined && dx * dx + dz * dz < 16) {
      const turn = Math.atan2(Math.sin(yaw - previousYaw), Math.cos(yaw - previousYaw));
      const heading = previousYaw + turn / 2;
      const travel = (dx * Math.sin(heading) + dz * Math.cos(heading)) / (K * rig.scale);
      for (const track of tracks) {
        const advance = travel - turn * track.gauge;
        if (Math.abs(advance) < 0.000001) continue;
        track.travel = (track.travel + advance) % trackLength;
        track.drive.rotation.x += advance / trackRadius;
        track.idler.rotation.x = track.drive.rotation.x;
        for (const shoe of track.shoes) {
          station(shoe.s + track.travel, point);
          shoe.bone.position.y = point.x;
          shoe.bone.position.z = point.y;
          shoe.bone.rotation.x = point.z - shoe.angle;
        }
      }
    }
    previous.copy(pos); previousYaw = yaw;
  }

  rig.animate = (dt, pose) => {
    const t = pose.t, tm = pose.time, a = pose.action;
    rollTracks();
    const tg = {
      y: 0, x: 0, pitch: 0, roll: 0, lift: 0.035 + Math.sin(tm * 1.4) * 0.012, tilt: -0.04, eyeYaw: pose.aimYaw * 0.9 + Math.sin(tm * 0.6) * 0.25, eyePitch: -pose.aimPitch + Math.sin(tm * 0.9) * 0.05,
      eyeRoll: 0, til: -0.25 + Math.sin(tm * 1.1) * 0.12, tilZ: Math.sin(tm * 0.8) * 0.2, shake: 0.004, sink: 0, forkRoll: 0, reach: 0,
    };
    if (a === 'move') {
      tg.pitch = 0.025; tg.lift = 0.16; tg.til = -0.5 - Math.min(0.4, pose.speed * 0.04); tg.tilZ = Math.sin(tm * 6) * 0.08; tg.eyeYaw = pose.aimYaw * 0.9; tg.shake = 0.006;
    } else if (a === 'windup') {
      const load = ss(0, .58, t);
      tg.lift = .12 * (1 - load); tg.tilt = -.025; tg.pitch = .038 * load;
      tg.til = .25; tg.eyeYaw = 0; tg.eyePitch = .10; tg.shake = .006;
      // The jab hurts on the last windup tick. Start the hydraulic stroke
      // before that boundary so the tines actually arrive with the hit.
      if (pose.cue === 'melee') {
        const release = ss(.72, .98, t);
        tg.reach = -.045 * load + .69 * release;
        tg.lift += .46 * release; tg.tilt -= .19 * release;
        tg.pitch -= .085 * release; tg.eyePitch -= .24 * release;
      }
    } else if (a === 'attack2') {
      tg.reach = .25; tg.lift = .015; tg.tilt = -.025;
      tg.pitch = .045; tg.til = -.85; tg.eyeYaw = 0; tg.eyePitch = .12;
    } else if (a === 'attack') {
      const carry = 1 - .35 * ss(.34, 1, t);
      tg.reach = .66 * carry; tg.lift = .46 + .18 * bump(t, 0, .47, 1);
      tg.tilt = -.19 - .08 * bump(t, 0, .47, 1); tg.pitch = -.055 * carry;
      tg.til = .33; tg.eyePitch = -.15; tg.eyeYaw = 0;
    } else if (a === 'recover') {
      const retract = ss(.13, .80, t);
      const jab = pose.cue === 'melee';
      tg.reach = (jab ? .43 : .25) * (1 - retract);
      tg.lift = jab ? .46 * (1 - ss(.09, .90, t)) : .13 * bump(t, 0, .3, .8);
      tg.tilt = jab ? -.19 * (1 - retract) : -.035;
      tg.pitch = .055 * bump(t, 0, .21, .78); tg.eyePitch = .29 * (1 - retract);
      tg.eyeYaw = 0; tg.til = -.78 * (1 - retract); tg.shake = .002;
    } else if (a === 'stagger') {
      const r = recoil(t, 3);
      tg.pitch = -0.42 * r; tg.lift = 0.3 * (1 - t); tg.tilt = -0.4 * Math.abs(r); tg.eyePitch = -0.5 * r; tg.til = 0.6 * r; tg.eyeYaw = 0;
    } else if (a === 'stun') {
      tg.eyeRoll = tm * 5; tg.eyePitch = 0.2; tg.eyeYaw = Math.sin(tm * 3) * 0.5; tg.tilZ = Math.sin(tm * 4) * 0.5; tg.til = -0.6; tg.lift = 0.12 + Math.sin(tm * 2.2) * 0.1; tg.forkRoll = Math.sin(tm * 3.1) * 0.05; tg.roll = Math.sin(tm * 5) * 0.03;
    } else if (a === 'death') {
      const f = bounceOut(ss(0.1, 0.7, t));
      tg.roll = f * 1.54; tg.y = Math.sin(ss(0.0, 0.5, t) * Math.PI) * 0.25 + f * 0.02; tg.pitch = -bump(t, 0, 0.15, 0.4) * 0.2;
      tg.lift = 0.5 * bump(t, 0, 0.2, 0.7); tg.tilt = 0.3 * ss(0.3, 0.8, t); tg.forkRoll = -0.25 * ss(0.4, 0.9, t); tg.eyePitch = 0.7 * ss(0.3, 0.8, t); tg.eyeYaw = 0.6 * t; tg.til = -1.3 * ss(0.3, 0.9, t); tg.shake = 0;
    } else if (a === 'spawn') {
      const u = easeOutBack(t);
      tg.y = -1.4 * (1 - u); tg.lift = 0.4 * (1 - t); tg.pitch = -0.2 * (1 - u); tg.eyePitch = -0.3 * (1 - t);
    } else if (a === 'roar') {
      tg.pitch = -0.4 - Math.sin(tm * 9) * 0.03; tg.lift = 0.75 + Math.sin(tm * 14) * 0.06; tg.tilt = -0.3; tg.shake = 0.018; tg.eyePitch = -0.35; tg.eyeYaw = 0; tg.til = 0.5;
    }
    const c = rig.blend(tg, dt, a === 'attack' || a === 'attack2' || a === 'windup' ? 30 : 18);
    const sh = c.shake;
    const hit = rig.impact;
    // Rock the suspended cab over the contact runs. The fork heels and
    // chrome slides are solved after the jolt so the pins stay connected.
    const tipping = a === 'death';
    const roll = tipping ? -hit.x*c.roll : c.roll-.11*hit.snap;
    const pitch = tipping ? hit.z*c.roll+c.pitch : c.pitch-.095*hit.spring;
    footing.support(pitch,roll,c.y-c.sink-.042*hit.compress,tipping || a === 'spawn');
    forks.position.set(0, .07 + Math.max(0, c.lift), -.03 + c.reach);
    forks.rotation.set(c.tilt-.19*hit.compress, 0, c.forkRoll+.15*hit.snap);
    if (a !== 'death' && a !== 'spawn') footing.clearForks();
    eye.rotation.set(c.eyePitch+.36*hit.spring, c.eyeYaw-.45*hit.snap, c.eyeRoll);
    tiller.rotation.set(c.til * 0.12, 0, c.tilZ * 0.08);
    poseRams();
    const revs = Math.min(1, pose.speed * 0.12 + (a === 'windup' || a === 'roar' ? 0.8 : 0) + (a === 'attack' ? 1 : 0.12));
    // The service lid trembles on its hinge while the loaded track stays planted.
    flap.rotation.x = a === 'death' ? 0 : -revs * (0.5 + Math.sin(tm * 43) * 0.3) - sh * (1 + Math.sin(tm * 53));
    flap.rotation.x -= .58*hit.compress;
    beacon.rotation.y = tm * (3 + pose.charge * 9);
    const dead = a === 'death' ? ss(0.2, 0.9, t) : 0;
    rig.mat.emitMul.value = (1 + pose.charge * 2.2 + (a === 'stun' ? Math.sin(tm * 21) * 0.5 - 0.3 : 0)) * (1 - dead * 0.95);
  };
  return rig;
}
