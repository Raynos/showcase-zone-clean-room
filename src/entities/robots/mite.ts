import { Matrix4, Quaternion, Vector3 } from 'three';
import type { RobotLook, RobotRig } from './types';
import { Rig, bump, easeOutBack, recoil, ss } from './common';

/** Crate Mite: a crate that grew legs and an appetite. */
export function makeMite(look: RobotLook): RobotRig {
  const rig = new Rig('mite', look, 0.7, 0.42);
  const p = rig.paint;
  const b = rig.useModel('mite', { glow2: p.glow2 === p.glow ? 0xff6a3a : p.glow2 });
  const { chassis, lid, jawL, jawR } = b;
  const rack = b['opt_' + look.variant + '_rack'];
  const pods = rack ? Array.from({ length: 4 }, (_, i) => b['opt_' + look.variant + '_pod' + i]) : [];
  let lastPacked: number | undefined, releasedAt = 0;
  const legs = Array.from({ length: 6 }, (_, i) => {
    const side = i < 3 ? 1 : -1;
    const fan = (1 - i % 3) * 0.55;
    return { hip: b['hip' + i], knee: b['knee' + i], side, tripod: i % 2 ? 1 : -1,
      reachX: Math.cos(fan) * .285, reachZ: Math.sin(fan) * .285 };
  });

  // Link centres and shoe height from the exported skeleton. Solve the knee in its
  // hinge plane after turning the hip toward the contact. Both pins stay assembled.
  const upper = legs[0].knee.position.length(), lower = Math.hypot(.075, .472);
  const restHip = Math.atan2(legs[0].knee.position.y, legs[0].knee.position.x);
  const restKnee = Math.atan2(-.472, .075) - restHip;
  const inverse = new Matrix4(), foot = new Vector3(), orientation = new Quaternion();
  const acos = (n: number) => Math.acos(Math.max(-1, Math.min(1, n)));
  function placeFeet(stride: number, spread: number, tuck: number, airborne: number) {
    chassis.updateMatrix();
    inverse.copy(chassis.matrix).invert();
    const root = rig.root, scale = rig.scale;
    orientation.copy(root.quaternion).invert();
    const cos = Math.cos(root.rotation.y), sin = Math.sin(root.rotation.y);
    const groundAt = look.groundAt, ground = groundAt?.(root.position.x, root.position.z) ?? 0;
    // Linear travel through stance cancels the root's advance. The other
    // tripod swings through a rounder arc on its way to the next foothold.
    const gait = Math.sin(rig.gait), travel = Math.asin(gait)*2/Math.PI;
    const strideLift = Math.cos(rig.gait) * .10 * stride;
    for (const { hip, knee, side, tripod, reachX, reachZ } of legs) {
      const x = hip.position.x + side * (reachX * spread - .12 * tuck);
      const strideZ = (tripod * strideLift > 0 ? gait : travel) * .214 * stride;
      const z = hip.position.z + reachZ * spread + tripod * strideZ - tuck * .12;
      const dx = (cos * x + sin * z) * scale, dz = (cos * z - sin * x) * scale;
      const grade = groundAt ? groundAt(root.position.x + dx, root.position.z + dz) - ground : 0;
      const lift = Math.max(0, tripod * strideLift);
      // The ground delta follows the actual terrain triangle. Root lift still owns the jump.
      foot.set(dx, grade * (1 - tuck) + scale * (lift + tuck * .25 + airborne), dz)
        .applyQuaternion(orientation).divide(root.scale).divideScalar(scale).applyMatrix4(inverse).sub(hip.position);
      const reach = Math.hypot(foot.x, foot.z), dist = Math.max(.001, Math.hypot(reach, foot.y));
      const upperAngle = Math.atan2(foot.y, reach) + acos((dist ** 2 + upper ** 2 - lower ** 2) / (2 * dist * upper));
      const kneeAngle = -acos((dist ** 2 - upper ** 2 - lower ** 2) / (2 * upper * lower));
      hip.rotation.set(0, Math.atan2(-side * foot.z, side * foot.x), side * (upperAngle - restHip), 'YZX');
      knee.rotation.z = side * (kneeAngle - restKnee);
    }
  }

  rig.socket('core', chassis, 0, 0, 0);
  rig.socket('head', lid, 0, 0.12, 0.27);
  rig.socket('muzzle', chassis, 0, 0.2, 0.32);
  rig.socket('weak', chassis, 0, 0.17, 0);     // the power cell under the lid
  // broken: lid thrown right back off the cell, body dropped askew on splayed legs
  rig.slump = (k, tm) => {
    lid.rotation.x -= (1.75 + Math.sin(tm * 3.1) * 0.05) * k;
    chassis.position.y += .012 * k; chassis.rotation.z += .13 * k; chassis.rotation.x += .03 * k;
    placeFeet(0, 1 + .55 * k, 0, 0);
  };

  rig.animate = (dt, pose) => {
    const t = pose.t, tm = pose.time, a = pose.action;
    const jousting = a === 'attack2' && pose.cue === 'charge';
    const pace = pose.speed / rig.scale;
    if (a === 'move' || jousting) rig.gait += (jousting ? 28 : Math.min(32, 9 + pace*4.9)) * dt;
    const idleChomp = Math.max(0, Math.sin(tm * 1.7 + 1)) ** 6;
    const tg = {
      y: Math.sin(tm * 3.1) * 0.012, z: 0, pitch: 0, roll: 0, yaw: Math.sin(tm * 0.7) * 0.18 + pose.aimYaw * 0.5,
      lid: 0.22 + idleChomp * 0.25 + Math.sin(tm * 2.3) * 0.03, amp: 0, spread: 1, sq: 1, jump: 0, flip: 0, tuck: 0, jaws: .08,
    };
    if (a === 'move') {
      tg.amp = Math.min(1, pace*.54); tg.pitch = 0.1; tg.lid = 0.16 + Math.abs(Math.sin(rig.gait)) * 0.12; tg.y = Math.abs(Math.sin(rig.gait)) * 0.02;
      tg.roll = Math.sin(rig.gait) * 0.05; tg.yaw = pose.aimYaw * 0.5;
    } else if (a === 'windup') {
      const load = ss(0, .68, t);
      tg.yaw = 0;
      if (pose.cue === 'charge') {
        // Couch Sir Nibbles' lance and brace the two outside legs.
        tg.pitch = .10*load; tg.roll = -.17*load; tg.y = -.07*load;
        tg.jaws = -.08; tg.lid = .04; tg.spread = 1+.42*load;
      } else if (pose.cue === 'leap') {
        tg.y = -.15 * load; tg.spread = 1 + .56 * load; tg.z = -.06 * load;
        tg.pitch = -.15 * load; tg.lid = .23 - .18 * load; tg.jaws = .16 + .25 * load;
      } else {
        // A bite deals damage at the windup boundary. Close the dogs on that beat.
        const snap = pose.cue === 'melee' ? ss(.87, 1, t) : 0;
        tg.lid = .22 + 1.13 * load - 1.28 * snap; tg.jaws = .1 + .70 * load - 1.04 * snap;
        tg.pitch = -.19 * load + .35 * snap; tg.z = -.08 * load + .26 * snap;
        tg.spread = 1 + .33 * load; tg.y = -.055 * load;
      }
    } else if (a === 'attack' && pose.cue === 'leap') {
      // The mob moves the root along its real ballistic arc. Only fold the links in flight.
      const air = ss(0, .21, t) * (1 - ss(.59, .94, t));
      tg.tuck = air; tg.spread = 1 + .47 * ss(.58, .95, t);
      tg.pitch = -.30 * air + .19 * ss(.58, 1, t);
      tg.lid = .12 + .85 * air; tg.jaws = .12 + .68 * air;
      tg.y = -.11 * ss(.85, 1, t); tg.yaw = 0;
    } else if (a === 'attack') {
      const thrust = 1 - ss(.19, .98, t);
      tg.z = .23 * thrust; tg.pitch = .20 * thrust;
      tg.lid = .035; tg.jaws = -.24; tg.spread = 1.32; tg.y = -.07; tg.yaw = 0;
    } else if (jousting) {
      tg.amp = 1; tg.lid = .08; tg.jaws = -.06; tg.pitch = .07;
      tg.y = -.07; tg.spread = 1.18; tg.yaw = 0;
    } else if (a === 'attack2' && pose.cue === 'summon') {
      // Gatecrasher and Sir Nibbles unlatch their brood from a planted crate.
      tg.lid = 1.44; tg.jaws = .78; tg.spread = 1.54; tg.y = -.12;
      tg.pitch = -.12 * (1 - t); tg.yaw = 0;
    } else if (a === 'attack2') {
      const crouch = bump(t, 0, 0.22, 0.34), air = bump(t, 0.3, 0.55, 0.8);
      tg.y = -crouch * 0.13; tg.sq = 1 - crouch * 0.22 + air * 0.12 - bump(t, 0.78, 0.84, 1) * 0.25;
      tg.jump = Math.sin(ss(0.3, 0.8, t) * Math.PI) * 1.0; tg.pitch = -crouch * 0.25 + (ss(0.3, 0.5, t) - ss(0.5, 0.8, t) * 1.9) * -0.5; tg.yaw = 0;
      tg.lid = t < 0.3 ? 0.3 : t < 0.78 ? 1.25 : -0.02; tg.spread = 1 + air * 0.35 + crouch * 0.15; tg.tuck = air * .55;
    } else if (a === 'recover') {
      const braced = 1 - ss(.38, .96, t);
      tg.y = -.14 * braced; tg.spread = 1 + .58 * braced;
      tg.pitch = .14 * braced; tg.jaws = .10 + .57 * braced;
      tg.lid = .21 + 1.08 * braced * ss(0, .26, t); tg.yaw = 0;
    } else if (a === 'stagger') {
      const r = recoil(t, 3);
      tg.pitch = -0.7 * r; tg.z = -0.22 * (1 - t) * (1 - t); tg.lid = 0.9 * (1 - t) + 0.2; tg.y = Math.abs(r) * 0.1; tg.yaw = 0;
    } else if (a === 'stun') {
      tg.roll = Math.sin(tm * 5.5) * 0.22; tg.pitch = Math.cos(tm * 4.3) * 0.12; tg.y = -0.07; tg.lid = 0.55 + Math.sin(tm * 11) * 0.2; tg.spread = 1.18; tg.yaw = Math.sin(tm * 2) * 0.4;
    } else if (a === 'death') {
      tg.flip = ss(0.05, 0.5, t); tg.jump = bump(t, 0, 0.25, 0.55) * 0.45; tg.y = -0.15 * ss(0.3, 0.6, t);
      tg.lid = 0.6 * (1 - ss(0.3, 0.6, t)); tg.spread = 1 - ss(0.5, 0.95, t) * 0.38; tg.tuck = ss(0.5, 0.95, t) * .85;
      tg.roll = Math.sin(tm * 30) * 0.06 * (1 - t) * ss(0.5, 0.7, t); tg.yaw = 0.5 * t;
    } else if (a === 'spawn') {
      const u = easeOutBack(t);
      tg.y = -0.8 * (1 - u); tg.sq = 0.6 + 0.4 * u; tg.lid = 0.4 + Math.abs(Math.sin(t * 20)) * 0.5 * (1 - t); tg.spread = 0.7 + 0.3 * u;
    } else if (a === 'roar') {
      tg.pitch = -0.4; tg.lid = 1.2 + Math.sin(tm * 50) * 0.06; tg.y = 0.03; tg.z = Math.sin(tm * 60) * 0.01; tg.spread = 1.15; tg.yaw = 0;
    }
    if (pose.broodPacked !== undefined) {
      if (pose.cue === 'summon' && a === 'windup') {
        const open = ss(.06, .72, t);
        tg.lid = .43 + 1.25 * open; tg.pitch = -.05 * open;
        tg.jaws = .14 + .43 * open; tg.spread = 1 + .42 * open;
      } else if (pose.cue === 'summon' && (a === 'attack2' || a === 'recover')) {
        const close = a === 'recover' ? ss(.42, 1, t) : 0;
        tg.lid = 1.68 - .94 * close;
      } else if (a === 'idle' || a === 'move') {
        tg.lid += pose.broodPacked ? .31 : .48;
      }
    }
    const c = rig.blend(tg, dt, a === 'attack' || a === 'attack2' ? 30 : 20);
    const hit = rig.impact;
    const tumble = c.flip * .23;
    chassis.position.set(hit.x*tumble, .42+c.y+c.jump-.055*hit.compress, c.z+hit.z*tumble);
    if (c.flip > .001) hit.tip(chassis,c.flip*Math.PI);
    else chassis.rotation.set(c.pitch-.17*hit.spring, c.yaw+.34*hit.snap, c.roll-.20*hit.snap);
    if (b.opt_nightElite) b.opt_nightElite.rotation.x = (pose.cue === 'charge' && (a === 'windup' || jousting) ? -.02 : -.29) + .22*hit.spring;
    chassis.scale.set(1 + (1 - c.sq) * 0.5, c.sq, 1 + (1 - c.sq) * 0.5);
    lid.rotation.x = -c.lid - .6*hit.compress - .27*hit.spring;
    if (rack) {
      // Cam followers lift the rear first. With the lid down, the entire load
      // nests below the planks. The open centre leaves the power cell exposed.
      const lift = ss(.54, 1.47, c.lid);
      rack.scale.setScalar(pose.broodPacked === undefined ? .0001 : 1);
      rack.position.y = -.058 + .328 * lift;
      rack.rotation.x = .46 * lift;
      const packed = pose.broodPacked;
      if (packed !== lastPacked) { lastPacked = packed; releasedAt = tm; }
      const firstPacked = pods.length - (packed ?? 0);
      // A spring lifts the next capsule out of its shoe before the transfer
      // flash. Its successor starts to rise on the preceding larva's birth.
      const eject = a === 'windup' && pose.cue === 'summon' ? ss(.80, 1, t)
        : firstPacked > 0 ? ss(0, .15, tm - releasedAt) : 0;
      for (let i = 0; i < pods.length; i++) {
        const stroke = i === firstPacked ? eject : 0;
        pods[i].position.y = .047 + .103 * stroke;
        pods[i].rotation.x = -.14 * stroke;
        pods[i].scale.setScalar(i < firstPacked ? .0001 : 1);
      }
    }
    jawL.rotation.y = -c.jaws-.43*hit.snap; jawR.rotation.y = c.jaws-.43*hit.snap;
    if (c.flip < .03 && a !== 'spawn') {
      placeFeet(c.amp, c.spread, c.tuck, c.jump);
    } else {
      // When the crate overturns its feet travel with the shell.
      for (const { hip, knee, side } of legs) {
        hip.rotation.set(0, 0, side * .46 * c.tuck);
        knee.rotation.z = -side * .72 * c.tuck;
      }
    }
    rig.mat.emitMul.value = 1 + pose.charge * 2.2 + (a === 'stun' ? Math.sin(tm * 23) * 0.5 - 0.3 : 0) - (a === 'death' ? ss(0.2, 0.9, t) * 0.95 : 0);
  };
  return rig;
}
