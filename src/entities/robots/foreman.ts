import { foremanBoots, wrenchFooting } from './foreman-footing';
import type { RobotLook, RobotRig } from './types';
import { Rig, legGround, bounceOut, bump, easeOutBack, recoil, ss, strike } from './common';

const HIP = 1.2;
/**
 * The Foreman: site overseer. Loves a schedule, hates you being on it. The body is the
 * authored model art/robots/foreman.py; this file poses its bones.
 */
export function makeForeman(look: RobotLook): RobotRig {
  const rig = new Rig('foreman', look, 3.0, 1.1);
  const p = rig.paint, v = look.variant;
  const hat = v === 'night' || v === 'nightElite' ? 0x939a93 : 0x988365, vest = v === 'rare' ? p.trim : 0x775440;
  // The pressure jacket, spun hard hat and leg plates have independent palette slots.
  const b = rig.useModel('foreman', { top: vest, top2: hat, bottom: v === 'night' || v === 'nightElite' ? 0x2e3634 : 0x47534a });
  const all = b.all, hips = b.hips, torso = b.torso, head = b.head, jaw = b.jaw, beacon = b.beacon, blast = b.blast;
  const legL = b.legL, legR = b.legR, shinL = b.shinL, shinR = b.shinR;
  const armR = b.armR, foreR = b.foreR, armL = b.armL, foreL = b.foreL;
  const setFeet = foremanBoots(rig.root, hips, b, rig.scale, look.groundAt);
  const setWrist = wrenchFooting(rig.root, foreR, b.wrench, look.groundAt);
  blast.scale.setScalar(0.001);
  rig.socket('core', torso, 0, 0.8, 0.2);
  rig.socket('head', head, 0, 1.15, 0);
  rig.socket('muzzle', b.wrench, 0, -.12, 1.6);
  rig.socket('whistle', head, 0, 0.13, 0.62);
  rig.socket('weak', beacon, 0, 0, 0);         // the beacon on its hard hat
  // broken: down on its haunches, chest pitched forward, head hung with the jaw open, hammer arm dropped
  rig.slump = (k, tm) => {
    hips.position.y -= 0.22 * k; hips.rotation.z += 0.06 * k;
    torso.rotation.x += 0.3 * k; torso.rotation.y -= 0.18 * k;
    head.rotation.x += (0.55 + Math.sin(tm * 1.9) * 0.04) * k; head.rotation.y += 0.25 * k;
    jaw.rotation.x = Math.max(jaw.rotation.x, 0.5 * k);
    armR.rotation.x = armR.rotation.x * (1 - k) + 0.2 * k; foreR.rotation.x = foreR.rotation.x * (1 - k) - 0.15 * k;
    armL.rotation.x = armL.rotation.x * (1 - k) + 0.3 * k; foreL.rotation.x = foreL.rotation.x * (1 - k) - 0.2 * k;
    setFeet(0,0,0,0);
    setWrist(b.wrench.rotation.x,0);
  };

  let bSpin = 0;
  rig.animate = (dt, pose) => {
    const t = pose.t, tm = pose.time, a = pose.action;
    if (a === 'move') rig.gait += Math.min(8, 1.8 + pose.speed * 1.4) * dt;
    const g = rig.gait;
    const br = Math.sin(tm * 1.3);
    // idle business: glance at the clipboard, tap the hammer
    const chk = ss(0.55, 0.75, Math.sin(tm * 0.37)) , tap = Math.max(0, Math.sin(tm * 2.6)) ** 6 * (1 - chk);
    const tg = {
      hy: br * 0.02, hz: 0, lean: 0.03 + br * 0.012, twist: pose.aimYaw * 0.3, roll: 0, lL: 0, lR: 0, liftL: 0, liftR: 0,
      hp: -pose.aimPitch * 0.5 + chk * 0.45, hyaw: pose.aimYaw * 0.5 * (1 - chk) + chk * 0.55 + Math.sin(tm * 0.6) * 0.15 * (1 - chk),
      aR: -0.15 - tap * 0.12, sR: 0.16, eR: -1.25 + tap * 0.3, wr: -.32, yR: -.19, wrist: .90, plant: 0, aL: -0.25 - chk * 0.55, sL: 0.05, bsp: 3, blast: 0, fall: 0, sink: 0,
      // knees, the clipboard's elbow, and the jaw chewing on its whistle
      kL: 0, kR: 0, eL: -0.1 * chk, jaw: 0.03 + Math.max(0, Math.sin(tm * 1.9)) ** 8 * 0.06,
    };
    const cue = pose.cue;
    const loading = a === 'windup', striking = a === 'attack' || a === 'attack2' || a === 'attack3';
    let seat = 0;
    if (a === 'move') {
      const s = Math.sin(g), c = Math.cos(g);
      tg.lL = s * 0.42; tg.lR = -s * 0.42; tg.liftL = Math.max(0, c) * 0.12; tg.liftR = Math.max(0, -c) * 0.12; tg.hy = Math.abs(c) * 0.07 - 0.05; tg.roll = c * 0.05; tg.twist = -s * 0.12; tg.lean = 0.1;
      tg.wrist = .40; tg.wr = -.53; tg.yR = -.50; tg.aR = .21 + s * .19; tg.eR = -.78 + c * .085; tg.sR = 0.1; tg.aL = -0.2 - s * 0.25; tg.hp = 0; tg.hyaw = pose.aimYaw * 0.5; tg.bsp = 5;
      tg.kL = Math.max(0, c) * 0.6; tg.kR = Math.max(0, -c) * 0.6; tg.eL = 0.1 + s * 0.08;
    } else if ((loading || striking) && cue === 'slam') {
      // Cock the spanner over the hard hat. The strike is already travelling
      // while the floor warning is visible and lands when that warning ends.
      const pull = loading ? ss(0, .47, t) : 1;
      const down = loading ? ss(.53, .98, t) : 1;
      const high = pull * (1 - down);
      tg.aR = -2.52 * high - .97 * down; tg.eR = -.64 * high + .19 * down;
      tg.wr = -.12 * high; tg.sR = .12 + .07 * high; tg.yR = -.10 * high + .25 * down;
      tg.wrist = -.19 * high + .31 * down;
      tg.lean = -.20 * high + .44 * down; tg.hy = .035 * high - .16 * down;
      tg.hz = .13 * down; tg.twist = .11 * high - .06 * down;
      tg.aL = -.66 * high + .24 * down; tg.sL = .21 + .32 * down;
      tg.eL = -.25 - .33 * down; tg.hp = -.16 * high + .14 * down;
      tg.hyaw = 0; tg.bsp = 6 + 11 * high;
      tg.kL = .17 * down; tg.kR = .15 * down;
      seat = loading ? Math.max(0, (t-.74)/.26) ** 2 : 1;
      tg.plant = seat;
    } else if ((loading || striking) && cue === 'melee') {
      // Draw outside the right shoulder then cut across the marked sector.
      const back = loading ? ss(0, .43, t) : 1, cut = loading ? ss(.50, 1, t) : 1;
      const follow = striking ? ss(0, .65, t) : 0;
      tg.twist = -.54 * back + .72 * cut + .22 * follow;
      tg.aR = .12 - .78 * cut; tg.sR = .47 - .35 * cut;
      tg.wr = -.16 + .23 * cut; tg.yR = -.65 * back + 1.05 * cut + .54 * follow;
      tg.eR = -.74 + .71 * cut; tg.wrist = .56 - .24 * cut;
      tg.lean = -.08 + .29 * cut; tg.hz = .21 * cut; tg.hy = -.065;
      tg.aL = -.32 + .42 * cut; tg.eL = -.35; tg.sL = .20 + .18 * cut;
      tg.hp = .07; tg.hyaw = -.31 * tg.twist; tg.bsp = 8;
    } else if ((loading || striking) && cue === 'charge') {
      const run = striking ? Math.sin(t*Math.PI*4) : 0;
      tg.lean = .28 + .12 * (loading ? t : 1); tg.hy = -.12; tg.hz = .12;
      tg.aR = -.66; tg.eR = -.46; tg.wrist = .47; tg.yR = .53; tg.sR = .12;
      tg.aL = -.76; tg.eL = -.48; tg.sL = .22; tg.hp = -.22; tg.hyaw = 0;
      tg.lL = run*.36; tg.lR = -run*.36; tg.kL = Math.max(0, run)*.35; tg.kR = Math.max(0,-run)*.35;
      tg.bsp = 12;
    } else if ((loading || striking) && cue === 'lob') {
      // Direct the scrap toss up and over the marked spot with the clipboard.
      const point = loading ? ss(.30, .97, t) : 1-ss(.30, 1, t);
      tg.twist = -.16 + .38 * point; tg.aL = -.42 - 1.31 * point;
      tg.eL = -.75 + .62 * point; tg.sL = .30; tg.wrist = .86;
      tg.hp = -.27 * point; tg.hyaw = .14; tg.lean = -.12 * point;
    } else if (loading && cue === 'summon') {
      const breath = ss(0, .72, t);
      tg.hp = -.26 * breath; tg.jaw = .09 * breath; tg.lean = -.16 * breath;
      tg.aL = -.25 - .72 * breath; tg.sL = .30; tg.eL = -.62;
      tg.aR = .12; tg.eR = -.65; tg.wrist = .81; tg.bsp = 10 + 15 * breath;
    } else if (a === 'windup') {
      tg.twist = 0.55 + t * 0.2; tg.aR = 0.5; tg.sR = 0.7 + t * 0.3; tg.eR = -1.0; tg.lean = -0.06; tg.hy = -0.08; tg.hyaw = -0.4; tg.hp = 0.1; tg.aL = -0.6; tg.bsp = 10 + t * 14; tg.eL = 0.15; tg.jaw = 0.1;
    } else if (a === 'attack') {
      // flat swing right-to-left across the front
      const s = strike(t, 0.26, 0.42, 1), w = Math.max(0, -s), h = Math.max(0, s);
      const on = Math.max(w, h);
      tg.twist = 0.7 * w - 0.9 * h; tg.aR = -0.1 * on - 0.15 * (1 - on); tg.sR = 1.2 * on + 0.16; tg.yR = -0.6 * w + 1.25 * h; tg.eR = -0.2 * on - 1.25 * (1 - on); tg.lean = -0.05 * w + 0.22 * h; tg.hz = 0.22 * h; tg.hy = -0.08;
      tg.lL = -0.25 * h; tg.lR = 0.3 * h; tg.hyaw = -0.3 * w + 0.5 * h; tg.hp = 0.1; tg.aL = -0.1 + 0.5 * h; tg.sL = 0.5 * h; tg.bsp = 8; tg.eL = 0.2 * h; tg.jaw = 0.14 * on;
    } else if (a === 'attack2') {
      const s = strike(t, 0.36, 0.5, 1), w = Math.max(0, -s), h = Math.max(0, s);
      tg.aR = -2.7 * w - 1.2 * h; tg.eR = -0.9 * w - 0.25 * h - 0.05; tg.sR = 0.15; tg.lean = -0.24 * w + 0.6 * h; tg.hy = 0.06 * w - 0.2 * h; tg.hz = 0.16 * h; tg.lL = 0.22 * h; tg.lR = 0.22 * h;
      tg.hp = -0.3 * w + 0.25 * h; tg.hyaw = 0; tg.aL = -0.6 * w + 0.3 * h; tg.sL = 0.3 * h; tg.bsp = 8; tg.jaw = 0.16 * w; tg.kL = 0.2 * h; tg.kR = 0.2 * h;
    } else if (a === 'attack3') {
      tg.wrist = .19;
      const inh = bump(t, 0, 0.18, 0.28), bl = ss(0.24, 0.32, t) - ss(0.82, 0.95, t);
      tg.lean = -0.25 * inh + 0.3 * bl + Math.sin(tm * 40) * 0.01 * bl; tg.hp = -0.35 * inh + 0.12 * bl; tg.hyaw = 0; tg.hy = 0.05 * inh - 0.06 * bl; tg.aL = -1.5 * bl - 0.3 * inh; tg.sL = 0.25 * bl;
      tg.aR = 0.3 * bl; tg.sR = 0.5 * bl; tg.eR = -0.5; tg.blast = bl; tg.bsp = 6 + 30 * bl; tg.eL = -0.25 * bl; tg.jaw = 0.2 * inh + Math.sin(tm * 40) * 0.02 * bl;
    } else if (a === 'recover') {
      tg.wrist = .17;
      tg.lean = 0.34 + Math.sin(tm * 4.4) * 0.02; tg.hy = -0.08; tg.aR = -0.3; tg.eR = -0.25; tg.sR = 0.1; tg.aL = 0.1; tg.hp = 0.4; tg.hyaw = 0; tg.bsp = 1; tg.eL = 0.25; tg.jaw = 0.12 + Math.sin(tm * 4.4) * 0.05;
    } else if (a === 'stagger') {
      const r = recoil(t, 3);
      tg.lean = -0.4 * r; tg.hz = -0.3 * (1 - t) * (1 - t); tg.lL = 0.35 * r; tg.aR = -0.9 * Math.abs(r); tg.sR = 0.7 * Math.abs(r); tg.eR = -0.6; tg.aL = -1.0 * Math.abs(r); tg.sL = 0.6 * Math.abs(r); tg.hp = -0.4 * r; tg.hyaw = 0; tg.bsp = 1; tg.eL = -0.4 * Math.abs(r); tg.jaw = 0.25 * Math.abs(r); tg.kR = 0.3 * Math.max(0, r);
    } else if (a === 'stun') {
      tg.lean = 0.18 + Math.sin(tm * 2.4) * 0.1; tg.roll = Math.cos(tm * 2.4) * 0.09; tg.hp = 0.25 + Math.sin(tm * 3.8) * 0.15; tg.hyaw = Math.cos(tm * 3.8) * 0.5; tg.aR = -0.1; tg.eR = -0.15; tg.aL = 0.2; tg.hy = -0.06; tg.bsp = 0.6; tg.eL = 0.3; tg.jaw = 0.18 + Math.sin(tm * 5) * 0.06;
    } else if (a === 'death') {
      // Brace on the spanner. The knees give first, the clock swings
      // over the stopped tool and the whistle drops a beat later.
      const seatTool = ss(.02,.38,t);
      const fold = bounceOut(ss(.24,.84,t));
      const nod = ss(.54,.88,t);
      tg.fall = bump(t,0,.21,.61);
      tg.hy = -.10*seatTool-.39*fold; tg.hz = -.18*fold;
      tg.twist = -.22*fold; tg.lean = .20*seatTool+.82*fold;
      tg.aR = -.68*seatTool-.57*fold; tg.eR = -.83+.64*fold;
      tg.sR = .24+.32*fold; tg.yR = -.27; tg.wr = -.11;
      tg.plant = seatTool; tg.wrist = .54;
      tg.aL = -.24-.71*fold; tg.sL = .18+.25*fold; tg.eL = -.39*fold;
      tg.hp = -.28*fold+.67*nod; tg.hyaw = .36*nod;
      tg.lL = -.41*fold; tg.lR = .16*fold;
      tg.bsp = 15*(1-t)**2; tg.jaw = .53*nod;
    } else if (a === 'spawn') {
      const u = easeOutBack(t);
      tg.sink = 3.3 * (1 - u); tg.lean = 0.4 * (1 - u); tg.hp = 0.5 * (1 - t); tg.aL = -0.8 * (1 - t); tg.bsp = 20 * (1 - t) + 3; tg.hyaw = 0;
    } else if (a === 'roar') {
      const s = Math.sin(tm * 7);
      tg.lean = -0.2 + Math.sin(tm * 26) * 0.012; tg.aR = -2.5 + Math.sin(tm * 7) * 0.2; tg.eR = -0.3; tg.sR = 0.5; tg.aL = -2.2; tg.sL = 0.6; tg.hp = -0.4; tg.hyaw = 0; tg.bsp = 30; tg.hy = 0.03;
      tg.liftL = Math.max(0, s) * 0.14; tg.liftR = Math.max(0, -s) * 0.14; tg.blast = 0.5 + Math.sin(tm * 9) * 0.3;
      tg.kL = Math.max(0, s) * 0.3; tg.kR = Math.max(0, -s) * 0.3; tg.eL = -0.4; tg.jaw = 0.22 + Math.sin(tm * 26) * 0.04;
    }
    b.deadlineHand.rotation.z = (1 - 2 * (pose.deadline ?? 0)) * 132 * Math.PI / 180;
    b.overtimeFlag.rotation.x = pose.overtime ? Math.PI : 0;
    const c = rig.blend(tg, dt, loading || striking ? 32 : 14);
    const hit = rig.impact;
    hit.tip(all,c.fall*.19);
    // The board slaps shut on a glance. A heavier hit folds the hips
    // under the tool while the helmet and whistle whip forward.
    all.position.y = -c.sink;
    hips.position.set(0,HIP+c.hy-.12*hit.compress,c.hz);
    hips.rotation.z = c.roll;
    torso.rotation.set(c.lean-.12*hit.spring,c.twist+.21*hit.snap,-.13*hit.snap);
    head.rotation.set(c.hp+.38*hit.compress,c.hyaw-.29*hit.snap,-.14*hit.snap);
    armR.rotation.set(c.aR, c.yR, -c.sR); foreR.rotation.set(c.eR, 0, c.wr);
    armL.rotation.set(c.aL, 0, c.sL); foreL.rotation.x = c.eL-.68*Math.abs(hit.snap);
    if (a === 'spawn') {
      const comp = Math.asin(Math.max(-0.6, Math.min(0.6, c.hz / HIP)));
      legL.rotation.x = -c.lL + comp; legR.rotation.x = -c.lR + comp;
      legL.position.y = c.liftL - c.hy + legGround(HIP, 0.42, -c.lL + comp); legR.position.y = c.liftR - c.hy + legGround(HIP, 0.42, -c.lR + comp);
      shinL.rotation.x = c.kL; shinR.rotation.x = c.kR;
      b.bootL.quaternion.identity(); b.bootR.quaternion.identity();
      b.wrench.rotation.x = c.wrist;
    } else {
      setFeet(c.lL,c.lR,c.liftL,c.liftR);
      setWrist(c.wrist, Math.max(c.plant, seat));
    }
    jaw.rotation.x = Math.max(0,c.jaw+.39*hit.spring);
    bSpin += c.bsp * dt; beacon.rotation.y = bSpin;
    const bl = Math.max(0, c.blast);
    const pulse = (tm * 3.2) % 1;
    // the shock rings are part of the body mesh: they shrink to nothing rather than hide
    const on = bl > 0.03 ? bl : 0;
    blast.scale.set((0.5 + pulse * 1.1) * on + 0.001, (0.5 + pulse * 1.1) * on + 0.001, (0.6 + pulse * 1.4) * on + 0.001);
    const dead = a === 'death' ? ss(0.3, 0.95, t) : 0;
    rig.mat.emitMul.value = (1 + pose.charge * 2.2 + (a === 'stun' ? Math.sin(tm * 16) * 0.5 - 0.3 : 0)) * (1 - dead * 0.95);
  };
  return rig;
}
