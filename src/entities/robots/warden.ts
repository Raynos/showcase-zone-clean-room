import type { RobotLook, RobotRig } from './types';
import { Rig, rotAbout, bounceOut, bump, easeOutBack, recoil, ss } from './common';
import { wardenLegs, wardenRam } from './warden-limbs';

const HIP = 1.15;
/** Vault Warden: a walking strongroom door. It has never once been opened politely. */
export function makeWarden(look: RobotLook): RobotRig {
  const rig = new Rig('warden', look, 3.2, 1.3);
  // the hull is white-grey, painted into the model; the palette's body colour is its armour.
  // The standard Warden wears safety yellow, the variants keep their own livery.
  const b = rig.useModel('warden', look.variant === 'normal' ? { body: 0xa58b63, body2: 0x80735e } : {});
  const all = b.all, hips = b.hips, torso = b.torso, dial = b.dial, head = b.head;
  const armL = b.armL, armR = b.armR, fist = b.fist;
  const setFeet = wardenLegs(rig,b), strokeRam = wardenRam(rig,fist,b.plunger,b.hammer);
  const strides = [0,0], lifts = [0,0];
  rig.socket('core', torso, 0, 0.98, 0.3);
  rig.socket('head', head, 0, 0.5, 0);
  rig.socket('muzzle', b.hammer, 0, -.59, 0);
  rig.socket('shield', b.shieldYoke, 0, .02, .23);
  rig.socket('weak', dial, 0, 0, 0.1);         // the vault dial in its chest
  // broken: shield arm dropped away from the dial, down on one side, head hung, fist on the floor
  rig.slump = (k, tm) => {
    hips.position.y -= 0.18 * k; hips.rotation.z += 0.08 * k;
    torso.rotation.x += 0.2 * k; torso.rotation.y -= 0.3 * k;
    head.rotation.x += (0.6 + Math.sin(tm * 1.7) * 0.03) * k;
    armL.rotation.set(armL.rotation.x * (1 - k) + 0.15 * k, armL.rotation.y, armL.rotation.z * (1 - k) + 0.75 * k);
    armR.rotation.x = armR.rotation.x * (1 - k) + 0.2 * k;
    dial.rotation.z += Math.sin(tm * 23) * 0.3 * k;
    setFeet(strides,lifts,true); strokeRam(.55*k,k,true);
  };

  let dialA = 0, tick = 0, bearing = 0;
  rig.animate = (dt, pose) => {
    const final = (pose.phase ?? 1) >= 3;
    b.shieldFace.scale.setScalar(final ? .0001 : 1);
    b.fracture.scale.setScalar(final ? 1 : .0001);
    const t = pose.t, tm = pose.time, a = pose.action;
    if (a === 'move') rig.gait += Math.min(7, 1.5 + pose.speed * 1.3) * dt;
    const g = rig.gait;
    const br = Math.sin(tm * 1.2);
    const tg = {
      hy: br * 0.02, hz: 0, lean: 0.05 + br * 0.012, twist: pose.aimYaw * 0.3 + Math.sin(tm * 0.4) * 0.06, roll: 0, lL: 0, lR: 0, liftL: 0, liftR: 0,
      hp: -pose.aimPitch * 0.5, hyaw: pose.aimYaw * 0.5 + Math.sin(tm * 0.55) * 0.35, aL: -0.12 + br * 0.02, sL: 0.05, aR: 0.05 - br * 0.02, sR: 0.12, ext: 0, fall: 0, sink: 0, dsp: 0.0, eL: -.18, eR: -.22, wrist: .08, plant: 0,
    };
    const cue = pose.cue;
    if (a === 'move') {
      const s = Math.sin(g), c = Math.cos(g);
      tg.lL = s * 0.4; tg.lR = -s * 0.4; tg.liftL = Math.max(0, c) * 0.12; tg.liftR = Math.max(0, -c) * 0.12; tg.hy = Math.abs(c) * 0.07 - 0.05; tg.roll = c * 0.06; tg.twist = -s * 0.14; tg.lean = 0.1;
      tg.aR = s * 0.3; tg.aL = -0.2 - s * 0.1; tg.hyaw = pose.aimYaw * 0.5; tg.dsp = 0.6;
    } else if (pose.sweepYaw !== undefined || (a === 'windup' && pose.cue === 'spin')) {
      // Keep both feet planted while the chest and dial turn on the waist race.
      tg.lean = .095; tg.twist = 0; tg.hyaw = 0; tg.hp = .10;
      tg.aL = -.30; tg.sL = .21; tg.aR = -.19; tg.sR = .24;
      tg.dsp = pose.sweepYaw !== undefined ? 8 : 2 + 6*t;
    } else if (cue === 'slam' && (a === 'windup' || a === 'attack2' || a === 'recover')) {
      // Damage and the expanding floor ring start at the windup boundary.
      const load = a === 'windup' ? ss(0,.50,t) : 1;
      const drop = a === 'windup' ? ss(.64,.97,t) : 1;
      const release = a === 'recover' ? ss(.08,.89,t) : 0;
      const raised = load*(1-drop), hit = drop*(1-release);
      tg.aR = -1.82*raised-.28*hit; tg.eR = -.22-1.32*raised+.18*hit; tg.sR = .15+.20*raised;
      tg.ext = .69*hit; tg.plant = hit; tg.lean = -.16*raised+.23*hit;
      tg.hy = -.05*raised-.28*hit; tg.hz = .12*hit;
      tg.aL = -.44*load; tg.eL = -.38; tg.wrist = .38; tg.twist = .12*raised-.10*hit;
      tg.hp = -.27*raised+.29*hit; tg.dsp = 2+5*raised;
    } else if (cue === 'melee' && (a === 'windup' || a === 'attack' || a === 'recover')) {
      const load = a === 'windup' ? ss(.02,.54,t) : 1;
      const drive = a === 'windup' ? ss(.68,.98,t) : 1;
      const release = a === 'recover' ? ss(.09,.90,t) : 0;
      const strike = drive*(1-release), brace = load*(1-drive);
      tg.aL = .34*brace-.64*strike; tg.eL = -.22-.56*brace+.13*strike; tg.wrist = .38*brace+.63*strike;
      tg.aR = -.30*brace+.47*strike; tg.eR = -.45; tg.sL = .10*brace-.48*strike; tg.sR = .16;
      tg.twist = .23*brace-.37*strike; tg.hz = -.09*brace+.22*strike; tg.hy = -.09*brace-.17*strike;
      tg.lean = -.10*brace+.18*strike; tg.hp = .11; tg.dsp = 3;
    } else if (a === 'windup' || a === 'attack2' || a === 'attack3' || a === 'recover') {
      const strength = a === 'windup' ? ss(.02,.65,t) : a === 'recover' ? 1-ss(.1,.86,t) : 1;
      if (cue === 'charge') {
        // Drive forward behind the wear plate with the ram tucked away.
        tg.aL = -.60*strength; tg.eL = -.30*strength; tg.wrist = .78*strength;
        tg.twist = -.24*strength; tg.lean = .16*strength; tg.hy = -.15*strength;
        tg.aR = .34*strength; tg.eR = -.78*strength;
        if (a === 'attack3') { rig.gait += dt*12; tg.lL = .32*Math.sin(rig.gait); tg.lR = -tg.lL;
          tg.liftL = .13*Math.max(0,Math.cos(rig.gait)); tg.liftR = .13*Math.max(0,-Math.cos(rig.gait)); }
      } else if (cue === 'summon') {
        tg.aR = -1.95*strength; tg.eR = -.67*strength; tg.sR = .27;
        tg.aL = -.36*strength; tg.wrist = .28; tg.hp = -.15*strength; tg.dsp = 8*strength;
      } else if (cue === 'leap') {
        const land = a === 'attack3' ? ss(.48,.89,t) : a === 'recover' ? strength : 0;
        tg.hy = -.24*strength; tg.aR = -1.04*strength+.78*land; tg.eR = -.53*(1-land);
        tg.sR = .32; tg.aL = -.49*strength; tg.wrist = .4*strength; tg.lean = .25*land; tg.ext = .55*land;
      } else {
        // Release the pressure rings through the lock while the arms brace.
        tg.hy = -.14*strength; tg.aL = -.55*strength; tg.wrist = .48*strength;
        tg.aR = -.29*strength; tg.eR = -.67*strength; tg.sR = .29;
        tg.hp = .15*strength; tg.dsp = 3+8*strength;
      }
    } else if (a === 'stagger') {
      const r = recoil(t, 3);
      tg.lean = 0.05 - 0.38 * r; tg.hz = -0.3 * (1 - t) * (1 - t); tg.lL = 0.3 * r; tg.aR = -0.8 * Math.abs(r); tg.sR = 0.6 * Math.abs(r); tg.aL = -0.6 * Math.abs(r); tg.sL = 0.5 * Math.abs(r); tg.hp = -0.35 * r; tg.hyaw = 0; tg.dsp = -8 * r;
    } else if (a === 'stun') {
      tg.lean = 0.2 + Math.sin(tm * 2.2) * 0.1; tg.roll = Math.cos(tm * 2.2) * 0.08; tg.hp = 0.3 + Math.sin(tm * 3.6) * 0.15; tg.hyaw = Math.cos(tm * 3.6) * 0.5; tg.aR = 0.1; tg.aL = 0.2 + Math.sin(tm * 2.2) * 0.1; tg.ext = 0.7; tg.dsp = Math.sin(tm * 1.7) * 5; tg.hy = -0.06;
    } else if (a === 'death') {
      const f = bounceOut(ss(0.25, 0.75, t));
      tg.fall = f; tg.lean = -0.12 * ss(0, 0.3, t); tg.hy = -0.05 * ss(0, 0.2, t); tg.aR = -1.2 * ss(0.2, 0.7, t); tg.sR = 1.1 * ss(0.3, 0.8, t); tg.aL = -0.4 * ss(0.2, 0.7, t); tg.sL = 1.0 * ss(0.3, 0.85, t);
      tg.ext = ss(0.5, 0.9, t); tg.hp = -0.4 * ss(0, 0.4, t); tg.hyaw = 0.6 * ss(0.5, 1, t); tg.lL = -0.3 * ss(0.3, 0.8, t); tg.lR = -0.12 * ss(0.3, 0.8, t); tg.dsp = 12 * (1 - t) * (1 - t);
    } else if (a === 'spawn') {
      const u = easeOutBack(t);
      tg.sink = 3.5 * (1 - u); tg.lean = 0.45 * (1 - u); tg.hp = 0.5 * (1 - t); tg.aL = -0.6 * (1 - t); tg.dsp = 14 * (1 - t); tg.hyaw = 0;
    } else if (a === 'roar') {
      const s = Math.sin(tm * 7);
      tg.lean = -0.2 + Math.sin(tm * 24) * 0.012; tg.aR = -0.5; tg.sR = 1.1; tg.aL = -0.3; tg.sL = 0.9; tg.ext = 0.6 + Math.sin(tm * 14) * 0.4; tg.hp = -0.45; tg.hyaw = 0; tg.dsp = 20; tg.hy = 0.03;
      tg.liftL = Math.max(0, s) * 0.14; tg.liftR = Math.max(0, -s) * 0.14;
    }
    const c = rig.blend(tg, dt, a === 'windup' || a.startsWith('attack') ? 27 : 15);
    const hit = rig.impact;
    hit.tip(all, c.fall*1.51);
    // The lock's counterweight twists first. On a crush, the yoke folds
    // in against the door while the weight travels down through both feet.
    all.position.y = -c.sink + c.fall * 0.42;
    hips.position.set(0, HIP - .065 + c.hy, c.hz);
    hips.rotation.z = c.roll;
    strides[0] = c.lL; strides[1] = c.lR; lifts[0] = c.liftL; lifts[1] = c.liftR;
    const live = a !== 'death' && a !== 'spawn';
    setFeet(strides,lifts,live);
    if (pose.sweepYaw !== undefined) bearing = pose.sweepYaw;
    else bearing = Math.atan2(Math.sin(bearing), Math.cos(bearing)) * Math.exp(-dt * 5);
    b.bearing.rotation.y = bearing;
    torso.rotation.set(c.lean-.15*hit.spring, c.twist+.22*hit.snap, -.09*hit.snap);
    head.rotation.set(c.hp+.34*hit.compress,c.hyaw-.37*hit.snap,0);
    armL.rotation.set(c.aL+.28*hit.compress,0,c.sL+.18*hit.snap); armR.rotation.set(c.aR, 0, -c.sR);
    b.shieldElbow.rotation.x = c.eL; rotAbout(b.shieldElbow,.04,-.68,.04);
    b.ramElbow.rotation.x = c.eR; rotAbout(b.ramElbow,0,-.54,0);
    b.shieldYoke.rotation.x = c.wrist-.48*hit.compress;
    // Seat the pad on the actual impact tick even when simulation and animation
    // advance at different rates. The arm and the return stroke remain damped.
    const seated = cue === 'slam' && ((a === 'windup' && t >= .97) || a === 'attack2');
    strokeRam(Math.max(0,c.ext),seated ? 1 : c.plant,live);
    // the dial ticks like a combination lock at rest, whirs under load
    tick -= dt;
    if (Math.abs(c.dsp) < 0.2) { if (tick <= 0) { tick = 0.55 + Math.random() * 0.8; dialA += (Math.random() > 0.5 ? 1 : -1) * 0.63; } }
    else dialA += c.dsp * dt;
    dial.rotation.z += (dialA-dial.rotation.z)*Math.min(1,dt*14);
    dial.rotation.z += hit.snap * Math.min(1,dt*20);
    const dead = a === 'death' ? ss(0.3, 0.95, t) : 0;
    rig.mat.emitMul.value = (1 + pose.charge * 2.2 + (a === 'stun' ? Math.sin(tm * 16) * 0.5 - 0.3 : 0)) * (1 - dead * 0.95);
  };
  return rig;
}
