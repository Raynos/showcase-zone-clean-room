import { EGAN } from '../../data/egan';
import * as THREE from 'three';
import { clamp } from '../../core/util';
import { RAY_WORLD } from '../../core/physics';
import { ScopeHint } from '../../ui/scope-hint';
import { navigation } from '../navigation';
import type { FieldQuest, FieldStep, Wave } from '../../data/quests-field';
import type { HumanPose, HumanoidRig } from '../../entities/humanoid/types';
import type { RobotKind } from '../../entities/robots/types';
import type { Game } from '../../game';
import { Geo } from '../../gfx/geo';
import { worldMat } from '../../gfx/material';
import { T } from '../../gfx/textures';
import type { Ctx } from '../../world/dressing/kit';
import { bandAt, PAL } from '../../world/layout';
import type { Mob, MobOpts } from '../mobs';
import { CAMPS } from '../../data/enemies';
import { OUTPOST_BY_ID } from '../../data/outposts';
import type { CrateEvent, ZoneEvents } from '../events';
import type { Interactable } from '../interact';
import type { Living } from '../living';
import { fieldSave, type DropAttempt } from './save';
import { playDt } from '../playclock';

/** A waypoint for the guide: a point, a moving point (re-read twice a second), or an area (r). */
export interface Target { x: number; z: number; y?: number; label: string; r?: number }

/** What a step controller is handed by the runner (systems/objectives/runner.ts). */
export interface StepCtx {
  g: Game; q: FieldQuest; i: number; key: string;
  /** this objective's count now */
  prog(): number;
  /** one more toward this objective (a `flag` event the quest log hears) */
  bump(): void;
  /** put an objective of this quest back to `to` (default: this one, to 0) */
  reset(to?: number, obj?: number): void;
  /** the attempt failed: say so; the step itself decides what goes back. `big`: the attempt is lost (an escort down, a
   *  defence broken, a clock run out), said as a headline with a sting rather than a warning line */
  fail(text: string, sub: string, big?: boolean): void;
  /** persisted point list for this objective (which nests, burrows... are done) */
  points(): number[];
  save(): void;
  /** runtime memory shared by the quest's steps (not saved) */
  mem: Record<string, unknown>;
  /** a robot that belongs to this attempt (tidied up when the step ends) */
  spawn(w: Wave, x: number, z: number, aggro?: boolean, o?: Partial<MobOpts>): Mob;
}
export interface Ctl {
  update(dt: number): void;
  target(): Target | null;
  dispose(): void;
  /** a run, an escort or a defence in progress (fast travel waits for it) */
  busy?(): boolean;
  /** keep drawing after the objective is met (an escort standing at the end of the road) */
  linger?(): boolean;
  plates?(): void;
  onDeath?(): void;
  onKill?(k: { kind: string; variant: string; name: string; id?: string }): void;
  onWeak?(m: Mob, zone: string): void;
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
type S<T extends FieldStep['t']> = Extract<FieldStep, { t: T }>;

const ground = (g: Game, x: number, z: number) => g.terrain.h(x, z);
const flat = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
/** distance from point p to the segment a-b, on the ground */
const segD = (px: number, pz: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L));
  return flat(px, pz, ax + dx * t, az + dz * t);
};
const pl = (g: Game) => g.player.pos;
// The shared save reader accepts finite numbers. Field counts used as array
// indices or lengths can only represent whole, completed actions.
function wholeSteps(c: StepCtx) {
  const n = c.prog();
  if (!Number.isInteger(n)) c.reset(Math.floor(n));
}
/** a soft pulse of light at a point that marks where to go (fx only: no meshes, no draw calls of its own) */
function beckon(g: Game, x: number, z: number, color: number, r = 1.6, t = 0) {
  if (Math.random() > 0.08) return;
  g.fx.ring({ x, y: ground(g, x, z) + 0.12, z }, r + Math.sin(t * 3) * 0.2, color, 0.9, 2.2);
  g.fx.emit({ x, y: ground(g, x, z) + 0.4, z }, { count: 2, speed: [0.4, 1], up: 3.2, life: [0.7, 1.2], size: [0.1, 0.18], color, glow: 3, gravity: -1.5, radius: r * 0.5 });
}
/** first person (or down the sights), and the eye ray */
function eye(g: Game): boolean {
  g.camera.getWorldPosition(_a); g.camera.getWorldDirection(_b);
  return g.cameraRig.view === 'first';
}
/** angle (rad) between the eye ray and a point */
function off(p: THREE.Vector3) { _c.copy(p).sub(_a); const d = _c.length(); _c.multiplyScalar(1 / Math.max(1e-4, d)); return Math.acos(clamp(_c.dot(_b), -1, 1)); }
/** nothing solid between the eye and a point */
function clear(g: Game, p: THREE.Vector3) {
  _d.copy(p).sub(_a); const d = _d.length(); _d.multiplyScalar(1 / d);
  const h = g.physics.raycast(_a, _d, d, RAY_WORLD);
  return !h || h.dist > d - 2.5;
}
function hurtSince(g: Game, hp0: number) { return g.state.d.hp < hp0 - 0.5; }
// Death can be reported in the middle of Mobs.update. Remove the failed
// attempt's survivors on the field tick, never while that list is being walked.
function standDown(g: Game, group: Mob[]) {
  for (const m of group) if (m.alive) g.mobs.remove(m);
  group.length = 0;
}

// ------------------------------------------------------------------ scan (look and hold)
/**
 * A spot to count a nest from: out of its robots' reach, with a clear line to it, toward the band's camp where
 * there is one (the way the player comes from). Tried at 26 then 32 m, round the compass from the camp's side.
 */
function vantageFor(g: Game, nest: THREE.Vector3, band: number, range: number): THREE.Vector3 {
  const o = OUTPOST_BY_ID['b' + band], a0 = o ? Math.atan2(o.x - nest.x, o.z - nest.z) : 0;
  const camps = (x: number, z: number, d: number) => CAMPS.every((cp) => flat(cp.x, cp.z, nest.x, nest.z) < 3 || flat(cp.x, cp.z, x, z) > d);
  const furniture = (x: number, z: number) => g.interact.list.every((i) => flat(i.pos.x, i.pos.z, x, z) > 5);
  // away from other robots' camps (past a mite's notice), off the outpost's furniture (a bench or a stall makes a
  // poor lookout) and not looking through its stalls; each rule gives way in turn where the ground allows no better
  const tiers: Array<(x: number, z: number) => boolean> = [
    (x, z) => camps(x, z, 25) && furniture(x, z) && (!o || segD(o.x, o.z, x, z, nest.x, nest.z) > 11),
    (x, z) => camps(x, z, 25) && furniture(x, z),
    (x, z) => camps(x, z, 20),
    () => true,
  ];
  for (const keep of tiers) for (const r of [26, 32, 20]) {
    if (r > range - 4) continue;
    for (let k = 0; k < 16; k++) {
      const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8);
      const x = nest.x + Math.sin(a) * r, z = nest.z + Math.cos(a) * r;
      if (Math.abs(x) > 245 || Math.abs(z) > 245 || g.terrain.slope(x, z) > 0.5 || !keep(x, z)) continue;
      _a.set(x, ground(g, x, z) + 1.7, z);
      if (clear(g, nest)) return new THREE.Vector3(x, ground(g, x, z), z);
    }
  }
  // (never the nest itself: toward the camp, at the edge of the scope's range)
  const r = Math.max(14, range - 6), x = nest.x + Math.sin(a0) * r, z = nest.z + Math.cos(a0) * r;
  return new THREE.Vector3(x, ground(g, x, z), z);
}
/**
 * Count from a distance: each nest has a vantage the waypoint goes to (never the nest itself, which kills a
 * level 2 hero). The hint follows the actual eye view and the guide's selected lookout.
 */
export function scan(c: StepCtx, s: S<'scan'>): Ctl {
  wholeSteps(c);
  const g = c.g, done = c.points(), P = s.pts.map(([x, z]) => new THREE.Vector3(x, ground(g, x, z) + 0.9, z));
  const V = P.map((p,i) => {
    const lookout = s.lookouts?.[i];
    if (!lookout) return vantageFor(g,p,c.q.band,s.range);
    const [x,z] = lookout;
    return new THREE.Vector3(x,ground(g,x,z),z);
  });
  let hold = 0, cur = -1, cool = 0;
  const sight = new ScopeHint(g, s.label);
  const spotted = (p: THREE.Vector3) => g.mobs.list.some((m) => m.alive && m.aggro && flat(m.pos.x, m.pos.z, p.x, p.z) < 18);
  // the first time the job is live: what it asks, said once at the start
  if (!done.length) g.hud.toast('Count from a distance', 'quest', 'Stand at the blue lookout. Keep the gold nest centered without firing.');
  return {
    update(dt) {
      if (!playDt(g, dt)) { sight.hide(); return; }
      cool -= dt;
      const fp = eye(g), p0 = pl(g);
      const goal = navigation(g).trail?.goal;
      let best = -1, ba = 0.13, at = -1, nearest = 6;
      P.forEach((p, i) => {
        if (done.includes(i)) return;
        // Two lookouts overlap. Use the same bearing as the gold waypoint.
        const dist = flat(V[i].x, V[i].z, p0.x, p0.z);
        if (dist < nearest && (!goal || (goal.x === V[i].x && goal.z === V[i].z))) { at = i; nearest = dist; }
        const d = p.distanceTo(_a);
        if (d > s.range) return;
        const a = off(p); if (a < ba) { ba = a; best = i; }
      });

      if (best >= 0 && fp && cool <= 0 && clear(g, P[best])) {
        if (cur !== best) { cur = best; hold = 0; }
        if (s.spoil && spotted(P[best])) { hold = 0; cur = -1; cool = 5; sight.hide(); c.fail('Spotted', 'They know they are being counted. Back off until they settle.'); return; }
        hold += dt;
        sight.show(P[best], hold / s.hold);
        if (hold >= s.hold) { done.push(best); c.save(); hold = 0; cur = -1; g.sfx('checkpoint'); c.bump(); }
      } else {
        if (hold > 0) { hold = Math.max(0, hold - dt * 2); if (hold === 0) cur = -1; }
        if (at >= 0 && cool <= 0 && !g.hud.inFight) sight.show(P[at], 0, best === at);
        else sight.hide();
      }
      P.forEach((p, i) => { if (!done.includes(i)) { beckon(g, p.x, p.z, 0xffcf3a, 2.2, g.time); beckon(g, V[i].x, V[i].z, 0x7ff0ff, 1.4, g.time); } });
    },
    target() {
      // the nearest nest's lookout, never the nest
      const p = pl(g); let t: Target | null = null, bd = 1e9;
      P.forEach((q, i) => { if (done.includes(i)) return; const d = flat(q.x, q.z, p.x, p.z); if (d < bd) { bd = d; t = { x: V[i].x, z: V[i].z, label: 'Lookout: scope the nest', r: 4 }; } });
      return t;
    },
    dispose() { sight.dispose(); },
  };
}

// ------------------------------------------------------------------ sabotage (channel at each device)
export function sabotage(c: StepCtx, s: S<'sabotage'>): Ctl {
  wholeSteps(c);
  const g = c.g, done = c.points();
  let chan = -1, t = 0, hp0 = 0, alerts = 0;
  const items = s.pts.map(([x, z], i) => g.interact.add({
    id: `fq_${c.q.id}_dev${i}`, pos: new THREE.Vector3(x, ground(g, x, z) + 0.6, z), radius: 2.8, icon: 'bolt', priority: 3,
    label: s.label, enabled: () => !done.includes(i) && chan < 0 && !g.player.dead,
    onUse: () => { chan = i; t = 0; hp0 = g.state.d.hp; g.sfx('lever'); },
  }));
  return {
    update(dt) {
      for (let i = 0; i < s.pts.length; i++) if (!done.includes(i) && i !== chan) beckon(g, s.pts[i][0], s.pts[i][1], 0xffa53a, 1.4, g.time);
      if (chan < 0) return;
      const [x, z] = s.pts[chan], p = pl(g);
      if (flat(p.x, p.z, x, z) > 3.2 || hurtSince(g, hp0) || g.player.dead) { chan = -1; g.sfx('ui_error'); g.hud.toast('Charge not set', 'warn', 'Stay on it, and do not get hit while it sets'); return; }
      t += dt;
      g.hud.setTimer('Setting charge', `${Math.max(0, s.chan - t).toFixed(1)}s`, `Burrow ${done.length + 1}/${s.pts.length}`);
      if (Math.random() < dt * 14) g.fx.emit({ x, y: ground(g, x, z) + 0.3, z }, { count: 2, speed: [1, 3], up: 2, life: [0.2, 0.5], size: [0.05, 0.1], color: 0xffb43a, glow: 4, gravity: 6, radius: 0.4 });
      if (t < s.chan) return;
      const i = chan; chan = -1; done.push(i); c.save();
      // anything awake nearby hears it go off
      const heard = g.mobs.list.some((m) => m.alive && m.aggro && flat(m.pos.x, m.pos.z, x, z) < 20);
      g.fx.ring({ x, y: ground(g, x, z) + 0.2, z }, 3.2, 0xffa53a, 0.5, 3); g.sfx('explode_small', { pos: _a.set(x, ground(g, x, z), z) }); g.cameraRig.shake(0.12);
      if (heard) {
        alerts++;
        for (let k = 0; k < s.alarm.n; k++) c.spawn(s.alarm, x + Math.cos(k * 2.1) * 2, z + Math.sin(k * 2.1) * 2, true);
        g.hud.toast('Heard you', 'warn', 'The family came up to see');
      } else { const f = c.mem as { quiet?: number }; f.quiet = (f.quiet ?? 0) + 1; g.hud.toast('Sealed quietly', 'good', 'Nothing heard it'); }
      c.bump();
    },
    target() {
      const p = pl(g); let t: Target | null = null, bd = 1e9;
      s.pts.forEach(([x, z], i) => { if (done.includes(i)) return; const d = flat(x, z, p.x, p.z); if (d < bd) { bd = d; t = { x, z, label: 'Burrow' }; } });
      return t;
    },
    onDeath() {
      chan = -1;
      if (!done.length) return;
      done.length = 0; c.save(); c.reset();
      c.fail('The mites dug back through', 'Every burrow needs sealing again');
    },
    busy: () => chan >= 0,
    dispose() { for (const it of items) g.interact.remove(it); void alerts; },
  };
}

// ------------------------------------------------------------------ escort
const ESCORT_LOOKS: Record<string, import('../../entities/humanoid/types').HumanLook> = {
  Egan: EGAN,
  Dace: { kind: 'townsfolk', skin: 0xe6ae86, hair: 0x7a3b1e, hairStyle: 'braid', top: 0x3f5f8c, bottom: 0x2f3640, accent: 0x6fb4ff, boots: 0x2a2624, hat: 'hardhat', extra: ['backpack', 'toolbelt'], height: 0.97, build: 0.95 },
};
function poseOf(): HumanPose {
  return { time: 0, locomotion: 'ground', speed: 0, moveX: 0, moveZ: 0, vy: 0, landT: 9, weapon: 'none', drawn: false, action: null, actionT: 0, aimPitch: 0, lean: 0, rollT: 0, lookYaw: 0, lookPitch: 0, climbPhase: 0 };
}
/**
 * Walk someone along a road. They keep a brisk pace with the player beside them; they stop and wait when the
 * player falls behind (and say how far), and they hold back from a fight rather than walk into it: robots on the
 * road ahead or on top of them stop them until the way is clear. Attackers go for the player first: a robot only
 * wears the escort down while nobody is fighting it. If the escort goes down (or the player does), the attempt
 * fails out loud (a headline and a sting) and the escort falls back to the last quarter of the road passed, not to
 * the start; talking to them there sets off again.
 */
export function escort(c: StepCtx, s: S<'escort'>): Ctl {
  const g = c.g, path = s.path, cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + flat(path[i][0], path[i][1], path[i - 1][0], path[i - 1][1]));
  const len = cum[cum.length - 1];
  const at = (sv: number, out: THREE.Vector3) => {
    let i = 0; while (i < path.length - 2 && cum[i + 1] < sv) i++;
    const a = path[i], b = path[i + 1], k = clamp((sv - cum[i]) / Math.max(1e-4, cum[i + 1] - cum[i]), 0, 1);
    return out.set(a[0] + (b[0] - a[0]) * k, 0, a[1] + (b[1] - a[1]) * k);
  };
  let rig: HumanoidRig | null = null;
  const pose = poseOf(), pos = new THREE.Vector3(), ipos = new THREE.Vector3();
  // Keep the last quarter even across reload. The runner discards it on abandonment.
  const pts = fieldSave(g).pts, quarter = pts[c.key]?.[0] ?? 0;
  let cp = quarter >= 1 && quarter <= 3 ? quarter * len / 4 : 0;
  const attackers: Mob[] = [];
  let sv = cp, hp = s.hp, state: 'wait' | 'walk' | 'hold' | 'done' = c.prog() >= 1 ? 'done' : 'wait', said = 0, yaw = 0;
  let fired = s.ambush.map((a) => a.at * len < cp);
  // why the escort is stopped, for the line under the name: '' walking
  let why: '' | 'hurt' | 'fight' | 'ahead' | 'behind' = '', whyT = 0;
  let blocker: Mob | null = null;
  const place = () => { at(sv, pos); pos.y = ground(g, pos.x, pos.z); };
  if (state === 'done') sv = len;
  place();
  if (g.human?.makeHumanoid) {
    rig = g.human.makeHumanoid(ESCORT_LOOKS[s.who] ?? { kind: 'townsfolk' }) as HumanoidRig;
    g.scene.add(rig.root);
  }
  const start = g.interact.add({
    id: `fq_${c.q.id}_go`, pos: ipos, radius: 3, icon: 'chat', priority: 3,
    label: () => (sv > 0 ? `Go on with ${s.who}` : `Set off with ${s.who}`), enabled: () => state === 'wait' && !g.player.dead,
    onUse: () => { standDown(g, attackers); state = 'walk'; hp = s.hp; g.sfx('quest_progress'); g.hud.toast(`${s.who}: "${sv > 0 ? 'From here, then. Keep them off me.' : 'Right behind you. Well, in front.'}"`, 'quest'); },
  });
  const foes = () => g.mobs.list.filter((m) => m.alive && !m.isBoss);
  const failEscort = (reason: string) => {
    state = 'wait'; sv = cp; hp = s.hp; fired = s.ambush.map((a) => a.at * len < cp); why = ''; place();
    ipos.copy(pos); ipos.y += 0.9;
    const left = Math.round((1 - cp / len) * 100);
    c.fail(reason, cp > 0 ? `${s.who} waits at the last stretch, ${left}% to go` : `${s.who} waits at the start`, true);
  };
  return {
    update(dt) {
      const p = pl(g), dp = flat(p.x, p.z, pos.x, pos.z);
      if (state === 'wait') standDown(g, attackers);
      ipos.set(pos.x, pos.y + 0.9, pos.z);
      let moving = false;
      if (state === 'walk' || state === 'hold') {
        if (dp > 65) { failEscort('You left the road'); return; }
        const all = foes();
        // attackers go for the player first: a robot on top of the escort hurts it only while nobody is fighting it
        let hurting = 0;
        for (const m of all) {
          if (!m.aggro || flat(m.pos.x, m.pos.z, pos.x, pos.z) > 3.4 + m.radius) continue;
          if (flat(m.pos.x, m.pos.z, p.x, p.z) < 9 && !g.player.dead) continue;
          hp -= (4 + m.level * 0.25) * dt; hurting++;
        }
        if (hp <= 0) { failEscort(`${s.who} is down`); return; }
        // a fight close by, or robots on the road ahead: the escort does not walk into it
        at(Math.min(len, sv + 7), _b);
        // (a fight is one by the escort, or the player's own within sight of it: never "waiting for you" while the
        // player is fighting the escort's attackers)
        const fight = all.some((m) => m.aggro && m.state !== 'return' && (flat(m.pos.x, m.pos.z, pos.x, pos.z) < 14 || (dp < 30 && flat(m.pos.x, m.pos.z, p.x, p.z) < 10)));
        // (robots standing on the road a few steps on: the waypoint goes to the nearest of them)
        blocker = null;
        if (!fight) { let bd = 6.5; for (const m of all) { const d = flat(m.pos.x, m.pos.z, _b.x, _b.z); if (d < bd) { bd = d; blocker = m; } } }
        const ahead = !!blocker;
        const behind = dp > (state === 'hold' && why === 'behind' ? 9 : 12);
        const now = hurting ? 'hurt' : fight ? 'fight' : ahead ? 'ahead' : behind ? 'behind' : '';
        // a reason holds for a moment before a lesser one replaces it, so the line does not flicker
        const rank = { hurt: 4, fight: 3, ahead: 2, behind: 1, '': 0 } as const;
        whyT -= dt;
        if (rank[now] >= rank[why] || whyT <= 0) { if (now !== why) whyT = 1.5; why = now; }
        // the escort's health rides in the HUD's timer slot, where it can be read with the escort off screen; the
        // line under it says what the escort is doing and why
        const line = why === 'hurt' ? 'Under attack: get them off' : why === 'fight' ? 'Holding back while you fight' : why === 'ahead' ? 'Waiting: robots on the road ahead'
          : why === 'behind' ? `Waiting for you: ${Math.round(dp)} m away` : 'Moving';
        g.state.events.emit('contentCue', { id: 'escort', key: c.key, danger: why === 'hurt' });
        g.hud.setTimer(s.who, `${Math.ceil((hp / s.hp) * 100)}%`, line, hp / s.hp);
        if (why && state === 'walk') { state = 'hold'; if (why === 'behind' && said <= 0) { said = 8; g.hud.toast(`${s.who}: "Not without you."`, 'quest'); } }
        if (!why && state === 'hold') state = 'walk';
        said -= dt;
        if (state === 'walk') {
          sv = Math.min(len, sv + s.speed * dt); moving = true;
          // every quarter of the road passed is a checkpoint
          const q = Math.floor((sv / len) * 4) / 4 * len;
          if (q > cp && sv < len) {
            cp = q; pts[c.key] = [Math.round(q / len * 4)]; c.save();
            g.hud.log(`${s.who} is ${Math.round((q / len) * 100)}% of the way. A fall from here starts from this stretch.`, 'quest');
          }
          at(Math.min(len, sv + 1), _b); const want = Math.atan2(_b.x - pos.x, _b.z - pos.z);
          yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * Math.min(1, dt * 6);
          place();
          s.ambush.forEach((a, k) => {
            if (fired[k] || sv / len < a.at) return;
            fired[k] = true;
            for (let n = 0; n < a.wave.n; n++) attackers.push(c.spawn(a.wave, a.from[0] + n * 2.2, a.from[1] + (n % 2) * 2, true));
            g.hud.toast('Ambush', 'warn', `They are coming for you. Keep them off ${s.who}.`); g.sfx('enemy_alert');
          });
          if (sv >= len) { state = 'done'; delete pts[c.key]; g.sfx('quest_progress'); c.bump(); }
        } else yaw += Math.atan2(Math.sin(Math.atan2(p.x - pos.x, p.z - pos.z) - yaw), Math.cos(Math.atan2(p.x - pos.x, p.z - pos.z) - yaw)) * Math.min(1, dt * 3);
      } else if (state === 'wait' || state === 'done') {
        const want = Math.atan2(p.x - pos.x, p.z - pos.z);
        if (dp < 12) yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * Math.min(1, dt * 3);
      }
      if (rig) {
        const vis = !g.interior && dp < 90;
        rig.root.visible = vis;
        if (vis) {
          pose.time += dt; pose.speed = moving ? s.speed : 0; pose.moveZ = moving ? 1 : 0;
          rig.root.position.copy(pos); rig.root.rotation.y = yaw;
          rig.update(dt, pose);
        }
      }
    },
    target() {
      if (state === 'wait') return { x: pos.x, z: pos.z, y: pos.y + 2.3, label: `Talk to ${s.who}` };
      if (state === 'done') return null;
      if (why === 'ahead' && blocker?.alive) return { x: blocker.pos.x, z: blocker.pos.z, label: 'Clear the road' };
      return { x: pos.x, z: pos.z, y: pos.y + 2.3, label: why === 'hurt' || why === 'fight' ? `Keep them off ${s.who}` : s.who };
    },
    plates() {
      const p = pl(g), d = flat(p.x, p.z, pos.x, pos.z);
      if (d > 40 || !rig || g.interior) return;
      g.hud.plate('fq_esc_' + c.q.id, _c.set(pos.x, pos.y + 2.05, pos.z), { name: s.who, title: state === 'wait' ? 'Escort' : undefined, hp: state === 'wait' ? undefined : Math.max(0, hp / s.hp), cls: 'npc', mark: state === 'wait' ? 'y' : '', markText: '!' });
    },
    onDeath() { if (state === 'walk' || state === 'hold') failEscort(`You went down`); },
    busy: () => state === 'walk' || state === 'hold',
    linger: () => state === 'done' && flat(pl(g).x, pl(g).z, pos.x, pos.z) < 45,
    dispose() { standDown(g, attackers); g.interact.remove(start); if (rig) { g.scene.remove(rig.root); rig.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry?.dispose?.(); }); } },
  };
}

// ------------------------------------------------------------------ defend
export function defend(c: StepCtx, s: S<'defend'>): Ctl {
  wholeSteps(c);
  const g = c.g, [x, z] = s.at;
  let state: 'idle' | 'gap' | 'wave' = 'idle', wave = c.prog(), live: Mob[] = [], hp = s.hp, away = 0, gap = 0;
  const begin = g.interact.add({
    id: `fq_${c.q.id}_def`, pos: new THREE.Vector3(x, ground(g, x, z) + 0.8, z), radius: 3.4, icon: 'shield', priority: 3,
    label: () => (c.prog() > 0 ? `Hold the ${s.label.toLowerCase()} · from wave ${c.prog() + 1}` : `Hold the ${s.label.toLowerCase()}`), enabled: () => state === 'idle' && !g.player.dead,
    onUse: () => { state = 'gap'; gap = 2.5; hp = s.hp; wave = c.prog(); g.sfx('gauntlet_start'); g.hud.banner('HOLD THE LINE', `${s.label} · ${s.waves.length} waves`, ''); },
  });
  // a failed hold keeps the waves already beaten: the next try starts at the wave that broke it
  const fail = (why: string) => {
    state = 'idle'; hp = s.hp; away = 0;
    wave = c.prog();
    c.fail(why, wave > 0 ? `${wave} of ${s.waves.length} waves held. Use the ${s.label.toLowerCase()} to go again from wave ${wave + 1}.` : `Use the ${s.label.toLowerCase()} to start again`, true);
  };
  return {
    update(dt) {
      if (state === 'idle') { standDown(g, live); beckon(g, x, z, 0xffe066, 2.4, g.time); return; }
      // Return to Brasswick clears outdoor mobs without killing them. A missing
      // wave must never count as a win, even during the eight-second grace.
      if (live.some(m => !m.alive && m.state !== 'dead')) { fail('You left the stack'); return; }
      const p = pl(g), dp = flat(p.x, p.z, x, z);
      away = dp > s.r ? away + dt : 0;
      if (away > 8) { fail('You left the stack'); return; }
      for (const m of live) if (m.alive && flat(m.pos.x, m.pos.z, x, z) < 3.6 + m.radius) hp -= (5 + m.level * 0.3) * dt;
      if (hp <= 0) { fail(`The ${s.label.toLowerCase()} is scattered`); return; }
      if (state === 'gap') {
        gap -= playDt(g, dt);
        g.hud.setTimer(`Wave ${wave + 1}/${s.waves.length}`, `${Math.max(0, gap).toFixed(0)}s`, away > 0 ? `Back to the stack: ${Math.ceil(8 - away)}s` : `${s.label} ${Math.round((hp / s.hp) * 100)}%`, hp / s.hp);
        if (gap <= 0) {
          const w = s.waves[wave]; state = 'wave'; standDown(g, live);
          for (let n = 0; n < w.n; n++) {
            const [entryX, entryZ] = s.entries[(wave + n) % s.entries.length];
            live.push(c.spawn(w, entryX, entryZ, true));
          }
          g.sfx('wave_start');
        }
        return;
      }
      const left = live.filter((m) => m.alive).length;
      g.hud.setTimer(`Wave ${wave + 1}/${s.waves.length}`, `${left} left`, away > 0 ? `Back to the stack: ${Math.ceil(8 - away)}s` : `${s.label} ${Math.round((hp / s.hp) * 100)}%`, hp / s.hp);
      // a robot that wandered off home is pulled back into the fight
      for (const m of live) if (m.alive && !m.aggro) m.aggro = true;
      if (!left) {
        wave++; g.sfx('wave_clear'); c.bump();
        if (wave >= s.waves.length) { state = 'idle'; return; }
        state = 'gap'; gap = 5;
      }
    },
    target() { return { x, z, label: s.label, r: s.r }; },
    plates() {
      if (state === 'idle' || g.interior) return;
      g.hud.plate('fq_def_' + c.q.id, _c.set(x, ground(g, x, z) + 3.4, z), { name: s.label, hp: Math.max(0, hp / s.hp), cls: 'npc' });
    },
    onDeath() { if (state !== 'idle') fail('You went down'); },
    busy: () => state !== 'idle',
    dispose() { standDown(g, live); g.interact.remove(begin); },
  };
}

// ------------------------------------------------------------------ timed run
export function run(c: StepCtx, s: S<'run'>): Ctl {
  const g = c.g, [sx, sz] = s.start, mount = () => (g.hooks.mountState?.() as string | undefined) ?? 'none';
  let on = false, t = 0, gate = 0;
  const horse = s.mode === 'horse';
  const go = () => { on = true; t = 0; gate = 0; g.sfx('course_start'); g.hud.banner(horse ? 'CHARGE RUN' : 'HOT DELIVERY', `${s.gates.length} gates · ${s.time}s`, ''); };
  const it = g.interact.add({
    id: `fq_${c.q.id}_run`, pos: new THREE.Vector3(sx, ground(g, sx, sz) + 0.8, sz), radius: horse ? 4.5 : 3, icon: horse ? 'horse' : 'kit', priority: 3, saddle: horse,
    label: () => (horse ? (g.state.flag('horse_whistle') ? 'Mount up, ride through the pylon' : 'Needs a horse: the Stable in Brasswick') : 'Pour an ingot'),
    enabled: () => !on && !g.player.dead,
    onUse: () => {
      if (horse && mount() !== 'horse') { g.sfx('ui_deny'); g.hud.toast('Mount up first', 'warn', g.state.flag('horse_whistle') ? 'Whistle for your horse, then ride through the pylon' : 'Borrow a horse at the Stable in Brasswick'); return; }
      if (!horse && mount() !== 'none') { g.sfx('ui_deny'); g.hud.toast('Off the horse', 'warn', 'Molten metal and horses do not mix'); return; }
      go();
    },
  });
  const fail = (why: string, sub: string) => { on = false; c.fail(why, sub, true); };
  return {
    update(dt) {
      if (!on) {
        beckon(g, sx, sz, horse ? 0x5ef0ff : 0xff7a3a, 2, g.time);
        // the saddle blocks prompts (world/west/mounts.ts): a rider takes the charge by riding through the pylon's ring
        const p = pl(g);
        if (horse && mount() === 'horse' && !g.player.dead && flat(p.x, p.z, sx, sz) < 4.5) go();
        return;
      }
      // the run's clock is a play clock (systems/playclock.ts): it waits out a cutscene or a menu that stops play
      t += playDt(g, dt);
      const left = s.time - t, p = pl(g), [gx, gz] = s.gates[gate];
      g.state.events.emit('contentCue', { id: 'countdown', key: c.key, left });
      g.hud.setTimer(s.label, `${Math.max(0, left).toFixed(1)}`, `Gate ${gate + 1}/${s.gates.length}`);
      if (Math.random() < dt * 10) g.fx.ring({ x: gx, y: ground(g, gx, gz) + 0.15, z: gz }, horse ? 4.5 : 3.2, horse ? 0x5ef0ff : 0xff7a3a, 0.5, 3);
      if (Math.random() < dt * 24) g.fx.emit({ x: gx, y: ground(g, gx, gz) + 0.3, z: gz }, { count: 2, speed: [0.5, 1], up: 6, life: [0.6, 1], size: [0.12, 0.2], color: horse ? 0x5ef0ff : 0xffa53a, glow: 4, gravity: -2, radius: 0.6 });
      if (!horse && mount() !== 'none') { fail('The ingot hit the ground', 'On foot only. Pour another at the crucible.'); return; }
      if (horse && mount() !== 'horse') { fail('The charge bled off', 'Stay in the saddle. Take another charge at the pylon.'); return; }
      if (left <= 0) { fail(horse ? 'The charge bled off' : 'The ingot went cold', horse ? 'Take another charge at the pylon' : 'Pour another at the crucible'); return; }
      if (flat(p.x, p.z, gx, gz) < (horse ? 5.5 : 4)) {
        gate++; g.sfx('ring_pass');
        if (gate >= s.gates.length) {
          on = false; g.sfx('lap_done');
          const f = c.mem as { best?: number }; f.best = t;
          g.hud.toast(`${t.toFixed(1)}s`, 'good', `${(s.time - t).toFixed(1)}s to spare`);
          c.bump();
        }
      }
    },
    target() {
      if (!on) return { x: sx, z: sz, label: horse ? 'Take the charge' : 'Crucible' };
      const [x, z] = s.gates[gate]; return { x, z, label: `Gate ${gate + 1}` };
    },
    onDeath() { if (on) fail('You went down', 'Start the run again at the outpost'); },
    busy: () => on,
    dispose() { g.interact.remove(it); },
  };
}

// ------------------------------------------------------------------ signs (a trail read in order)
export function signs(c: StepCtx, s: S<'signs'>): Ctl {
  wholeSteps(c);
  const g = c.g;
  delete fieldSave(g).hunts[c.q.id + ':' + (c.i + 1)];
  const items = s.pts.map(([x, z], i) => g.interact.add({
    id: `fq_${c.q.id}_sign${i}`, pos: new THREE.Vector3(x, ground(g, x, z) + 0.5, z), radius: 2.8, icon: 'eye', priority: 3,
    label: 'Look closer', enabled: () => c.prog() === i,
    onUse: () => { g.hud.toast(s.texts[i], 'quest', i < s.pts.length - 1 ? 'The trail goes on' : 'The thief is close'); g.sfx('secret'); c.bump(); },
  }));
  return {
    update() { const i = c.prog(); if (i < s.pts.length) beckon(g, s.pts[i][0], s.pts[i][1], 0x7ff0ff, 1.2, g.time); },
    target() { const i = c.prog(); if (i >= s.pts.length) return null; const [x, z] = s.pts[i]; return { x, z, label: 'Sign' }; },
    dispose() { for (const it of items) g.interact.remove(it); },
  };
}

// ------------------------------------------------------------------ a named rare at the end of the trail
export function rare(c: StepCtx, s: S<'rare'>): Ctl {
  const g = c.g, [x, z] = s.at;
  const hunts = fieldSave(g).hunts, prior = hunts[c.key];
  let t = Number.isFinite(prior) && prior > 0 && prior < s.time ? prior : 0;
  let mob: Mob | null = null, gone = false;
  const pursuing = () => {
    if (!mob?.alive) return false;
    const p = pl(g);
    return flat(p.x, p.z, mob.pos.x, mob.pos.z) < (mob.aggro ? 95 : 40);
  };
  return {
    update(dt) {
      const p = pl(g);
      // Travel removes actors without a kill. Rebuild only on returning to the trail.
      if (mob && !mob.alive) mob = null;
      if (!mob && !gone && flat(p.x, p.z, x, z) < 70) { mob = c.spawn({ kind: s.kind, n: 1, level: s.level }, x, z, false, { variant: 'rare', name: s.name }); g.hud.toast(s.name, 'warn', 'It knows you are following'); }
      if (!mob || !pursuing()) return;
      t += playDt(g, dt);
      hunts[c.key] = t; c.save();
      g.state.events.emit('contentCue', { id: 'countdown', key: c.key, left: s.time - t });
      g.hud.setTimer(s.name, `${Math.ceil(Math.max(0, s.time - t))}s`, 'before it gets away');
      if (t >= s.time) {
        g.fx.ring({ x: mob.pos.x, y: mob.pos.y + 0.5, z: mob.pos.z }, 3, 0x7ff0ff, 0.5, 3); g.sfx('teleport', { pos: mob.pos });
        g.mobs.remove(mob); mob = null; delete hunts[c.key];
        // it got away: the trail picks up again at its last sign
        c.reset(Math.max(0, (c.q.objectives[c.i - 1]?.n ?? 1) - 1), c.i - 1);
        c.fail(`${s.name} got away`, 'Pick the trail up again at the last sign', true);
        gone = true;
      }
    },
    target() { if (mob?.alive) return { x: mob.pos.x, z: mob.pos.z, label: s.name }; return { x, z, label: s.name }; },
    onKill(k) { if (mob?.state === 'dead' && k.name === s.name) { gone = true; mob = null; delete hunts[c.key]; c.bump(); } },
    busy: () => t > 0 && pursuing(),
    dispose() { if (mob?.alive) g.mobs.remove(mob); },
  };
}

// ------------------------------------------------------------------ sequence (read the lamp, touch the stakes)
/**
 * Watch the lamp, then touch the stakes in the order it flashes. The rule stays on screen while it is being
 * solved: near the lamp the timer slot spells out each flash as it is seen; once a whole round has been watched
 * it holds the order, the count, and which stake is next, and the waypoint goes to that stake.
 */
export function sequence(c: StepCtx, s: S<'sequence'>): Ctl {
  wholeSteps(c);
  const g = c.g, [lx, lz] = s.lamp;
  const pts = fieldSave(g).pts, stored = pts[c.key];
  const known = (stored?.length === 3 || stored?.length === 4) && [0, 1, 2].every(i => stored.slice(0, 3).includes(i));
  if (!known && c.prog() > 0) c.reset();
  const perm = () => { const o = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  let order = known ? stored.slice(0, 3) : perm(), t = 0;
  // the flashes seen in this round (from its first), and whether a whole round has been watched
  let seen: number[] = [], read = known && stored.length === 3, lastN = -1;
  const Name = (i: number) => s.names[i].charAt(0).toUpperCase() + s.names[i].slice(1);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0x222222, fog: false }));
  lamp.position.set(lx, ground(g, lx, lz) + 1.92, lz); g.scene.add(lamp);
  const items = s.stakes.map(([x, z], i) => g.interact.add({
    id: `fq_${c.q.id}_stake${i}`, pos: new THREE.Vector3(x, ground(g, x, z) + 0.8, z), radius: 2.6, icon: 'interact', priority: 3,
    label: `Reset the ${s.names[i]} stake`, enabled: () => c.prog() < 3,
    onUse: () => {
      const want = order[c.prog()];
      if (i === want) {
        // A lucky guess saves the order but does not reveal it on reload.
        if (c.prog() === 2) delete pts[c.key]; else pts[c.key] = read ? order : [...order, -1];
        g.sfx('plate_click'); g.fx.ring({ x, y: ground(g, x, z) + 0.2, z }, 1.6, s.colors[i], 0.5, 3); c.bump(); return;
      }
      // out of true: the line jumps
      g.sfx('arc_zap'); g.fx.emit({ x, y: ground(g, x, z) + 1, z }, { count: 18, speed: [2, 6], up: 2, life: [0.2, 0.5], size: [0.05, 0.12], color: 0x9fd8ff, glow: 5, gravity: 4, radius: 0.3 });
      g.combat.hurtPlayer(Math.round(g.state.maxHp * 0.06), { x, y: ground(g, x, z) + 1, z }, 1, null, false, 'Live stake', 'Follow the lamp order');
      delete pts[c.key]; order = perm(); t = 0; c.reset(); seen = []; read = false; lastN = -1;
      c.fail('Out of true', 'The order changed. Watch the lamp again.');
    },
  }));
  return {
    update(dt) {
      t += dt;
      // three flashes then a dark rest: 0.7 s on, 0.25 s off each, 1.8 s rest
      const cyc = 3 * 0.95 + 1.8, k = t % cyc, n = Math.floor(k / 0.95), on = n < 3 && k - n * 0.95 < 0.7;
      (lamp.material as THREE.MeshBasicMaterial).color.setHex(on ? s.colors[order[n]] : 0x222222);
      lamp.visible = !g.interior && flat(pl(g).x, pl(g).z, lx, lz) < 80;
      if (Math.random() < dt * 3 && on) g.fx.emit(lamp.position, { count: 1, speed: [0.2, 0.5], up: 0.6, life: [0.4, 0.7], size: [0.2, 0.3], color: s.colors[order[n]], glow: 4, gravity: 0, radius: 0.05 });
      // reading it: a flash counts when the player is near enough to see the lamp; a round read from its first flash is the order
      const p = pl(g), dl = flat(p.x, p.z, lx, lz);
      if (on && n !== lastN && dl < 32 && !g.interior) {
        lastN = n;
        if (n === 0) seen = [];
        if (seen.length === n) seen.push(order[n]);
        if (!read && seen.length === 3) { read = true; pts[c.key] = order; c.save(); }
      }
      if (!on && n >= 3) lastN = -1;
      if (c.prog() >= 3 || dl > 60 || g.interior) return;
      if (read) g.hud.setTimer(`Lamp order: ${order.map((i) => s.names[i]).join(', ')}`, `${c.prog()}/3`, `Next: the ${s.names[order[c.prog()]]} stake`);
      else g.hud.setTimer('Theodolite lamp', seen.length ? seen.map((i) => s.names[i].toUpperCase()).join(' ') : 'WATCH', dl < 32 ? 'It flashes the stake order' : 'Go closer to read the lamp');
    },
    target() {
      const p = pl(g);
      // until the lamp has been read the waypoint sits on it; once read, on the next stake in its order
      if (read && c.prog() < 3) { const i = order[c.prog()], [x, z] = s.stakes[i]; return { x, z, label: `${Name(i)} stake` }; }
      return { x: lx, z: lz, y: ground(g, lx, lz) + 2.6, label: flat(p.x, p.z, lx, lz) > 30 ? 'Theodolite' : 'Watch the lamp' };
    },
    dispose() { for (const it of items) g.interact.remove(it); g.scene.remove(lamp); lamp.geometry.dispose(); (lamp.material as THREE.Material).dispose(); },
  };
}

// ------------------------------------------------------------------ route (three breakers, three lamps)
const ROUTE = [[1, 1, 0], [0, 1, 1], [1, 1, 1]];
export function route(c: StepCtx, s: S<'route'>): Ctl {
  const g = c.g, [x, z] = s.at, cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
  const wpt = (lx: number) => [x + lx * cy, z - lx * sy] as const;
  const pts = fieldSave(g).pts, saved = pts[c.key];
  let lit = [0, 0, 0], throws = 0;
  const scramble = () => {
    const mask = Math.floor(Math.random() * 7); // all patterns except the solved one
    lit = [mask & 1, (mask >> 1) & 1, mask >> 2]; throws = 0;
  };
  if (saved?.length === 4 && saved[3] >= 0 && saved[3] < s.heat &&
      saved.slice(0, 3).every(v => v === 0 || v === 1) && saved.slice(0, 3).includes(0)) {
    lit = saved.slice(0, 3); throws = saved[3];
  } else scramble();
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ fog: false }), 3);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  const lampY = ground(g, x, z) + 2.35;
  for (let i = 0; i < 3; i++) { const [px, pz] = wpt((i - 1) * 2.2); m4.makeTranslation(px, lampY, pz); mesh.setMatrixAt(i, m4); }
  const paint = () => { for (let i = 0; i < 3; i++) mesh.setColorAt(i, col.setHex(lit[i] ? 0x7dffb0 : 0x3a1a14)); if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
  paint(); g.scene.add(mesh);
  const items = [0, 1, 2].map((i) => { const [px, pz] = wpt((i - 1) * 2.2); return g.interact.add({
    id: `fq_${c.q.id}_brk${i}`, pos: new THREE.Vector3(px, ground(g, px, pz) + 0.9, pz), radius: 1.5, icon: 'bolt', priority: 3,
    label: `Throw breaker ${'ABC'[i]}`, enabled: () => c.prog() < 1,
    onUse: () => {
      for (let k = 0; k < 3; k++) if (ROUTE[i][k]) lit[k] ^= 1;
      throws++; paint(); g.sfx('lever');
      if (lit.every(Boolean)) { delete pts[c.key]; g.sfx('beacon_lit'); g.hud.toast('Coolant routed', 'good', `${throws} throws`); c.bump(); return; }
      if (throws >= s.heat) {
        g.sfx('explosion'); g.cameraRig.shake(0.3);
        g.fx.emit({ x: px, y: ground(g, px, pz) + 1.5, z: pz }, { count: 30, speed: [3, 8], up: 3, life: [0.3, 0.7], size: [0.06, 0.14], color: 0xffb43a, glow: 5, gravity: 6, radius: 0.5 });
        for (let n = 0; n < s.wave.n; n++) c.spawn(s.wave, x + 9 + n * 2, z - 8, true);
        scramble(); paint();
        c.fail('Overload', 'The welders heard that. The lamps are scrambled: try again.');
      } else if (throws === s.heat - 1) g.hud.toast('Running hot', 'warn', 'One more wrong throw overloads it');
      pts[c.key] = [...lit, throws]; c.save();
    },
  }); });
  return {
    update() { mesh.visible = !g.interior && flat(pl(g).x, pl(g).z, x, z) < 70; },
    target() { return { x, z, label: 'Coolant manifold' }; },
    dispose() { for (const it of items) g.interact.remove(it); g.scene.remove(mesh); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); },
  };
}

// Camps do not spawn an elite within 16 m of the hero. After a close kill
// or a reload on its post, show a place to wait on the outpost side.
function eliteTarget(c: StepCtx, id: string): Target | null {
  const g = c.g, slot = g.mobs.elites.find(e => e.def.id === id);
  if (!slot) return null;
  const { mob, def: { x, z, name } } = slot;
  if (mob?.alive) return { x: mob.pos.x, z: mob.pos.z, label: name };
  const p = pl(g);
  if (flat(x, z, p.x, p.z) < 26) {
    const post = OUTPOST_BY_ID['b' + c.q.band], bearing = Math.atan2(post.z - z, post.x - x);
    for (const offset of [0, .4, -.4, .8, -.8, 1.2, -1.2]) {
      const px = x + 22 * Math.cos(bearing + offset), pz = z + 22 * Math.sin(bearing + offset);
      if (bandAt(px, pz)?.id === c.q.band && g.ground.check(px, ground(g, px, pz) + .08, pz) === 'ok') {
        return { x: px, z: pz, label: 'Wait here for ' + name, r: 3 };
      }
    }
  }
  return { x, z, label: name };
}

// ------------------------------------------------------------------ weak points in order
export function weak(c: StepCtx, s: S<'weak'>): Ctl {
  wholeSteps(c);
  const g = c.g, at = new WeakMap<Mob, number>();
  const name = (z: string) => z.toLowerCase();
  const matches = (m: Mob) => (s.elite ? m.elite?.id === s.elite : m.kind === s.kind);
  // an elite job starts over on a robot that has reset and mended
  let earlyKill = '';
  // The killing shot emits kill inside strikeTarget, before the runner reports
  // its weak point and before the next objective can install its listener.
  const finish = () => {
    earlyKill = '';
    const next = c.q.steps[c.i + 1];
    if (next?.t === 'elite' && next.id === s.elite) {
      g.state.events.emit('flag', { key: `fq:${c.q.id}:${c.i + 1}` });
    }
  };
  return {
    update() {
      if (!s.elite) return;
      if (earlyKill) {
        c.reset();
        c.fail(`${earlyKill} went down too soon`, `Next one: ${s.order.map(name).join(', then ')}, then finish it`);
        earlyKill = '';
      }
      const slot = g.mobs.jobElite(s.elite);
      const m = slot?.mob;
      if (m?.alive && c.prog() > 0 && (!at.has(m) || (!m.aggro && m.hp >= m.maxHp * 0.999))) {
        c.reset(); at.delete(m); g.hud.toast(`${s.label} recalibrated`, 'warn', 'Start again with the ' + name(s.order[0]));
      }
    },
    target() {
      if (s.elite) return eliteTarget(c, s.elite);
      const p = pl(g);
      let best: Target | null = null, nearest = Infinity;
      const consider = (x: number, z: number) => {
        const distance = flat(x, z, p.x, p.z);
        if (distance < nearest) { nearest = distance; best = { x, z, label: s.label }; }
      };
      // Across the Blast Wall a higher-level camp can be closer to town.
      for (const m of g.mobs.list) {
        if (m.alive && m.targetable && !m.elite && m.kind === s.kind && m.camp?.def.band === c.q.band && at.get(m) !== s.order.length) consider(m.pos.x, m.pos.z);
      }
      if (!best) for (const camp of CAMPS) {
        if (camp.band === c.q.band && camp.kind === s.kind && !camp.night && flat(p.x, p.z, camp.x, camp.z) > 14) consider(camp.x, camp.z);
      }
      return best;
    },
    onWeak(m, zone) {
      if (!matches(m) || !s.order.includes(zone)) return;
      const k = at.get(m) ?? 0, want = s.order[k];
      if (!want || (!m.alive && k + 1 < s.order.length)) return;
      if (zone === want) {
        at.set(m, k + 1);
        if (s.elite) {
          c.bump();
          if (earlyKill && k + 1 === s.order.length) { finish(); g.state.save(); }
        } else if (k + 1 >= s.order.length) { g.sfx('quest_progress'); c.bump(); return; }
        if (k + 1 < s.order.length) g.hud.toast(`${name(zone)} broken`, 'good', `Now the ${name(s.order[k + 1])}`);
        return;
      }
      if (k === 0) return;
      // out of order: this robot's calibration is spoiled
      at.set(m, 0);
      if (s.elite) c.reset();
      c.fail('Out of order', `Start again with the ${name(s.order[0])}`);
    },
    onKill(k) {
      if (!s.elite || k.id !== s.elite) return;
      if (c.prog() >= s.order.length) finish();
      else earlyKill = k.name;
    },
    dispose() {},
  };
}

// ------------------------------------------------------------------ a fresh kill of a named elite
export function elite(c: StepCtx, s: S<'elite'>): Ctl {
  const g = c.g;
  return {
    update() {
      g.mobs.jobElite(s.id);
    },
    target: () => eliteTarget(c, s.id),
    onKill(k) { if (k.id === s.id) c.bump(); },
    dispose() { /* nothing */ },
  };
}

// ------------------------------------------------------------------ use (a one-off interaction)
export function use(c: StepCtx, s: S<'use'>): Ctl {
  const g = c.g, [x, z] = s.at;
  const it = g.interact.add({ id: `fq_${c.q.id}_use${c.i}`, pos: new THREE.Vector3(x, ground(g, x, z) + 1, z), radius: 2.6, icon: s.icon, priority: 3, label: s.label,
    enabled: () => c.prog() < 1, onUse: () => { g.sfx('plate_click'); g.cameraRig.shake(0.05); c.bump(); } });
  return {
    update() { beckon(g, x, z, 0xb98aff, 1.2, g.time); },
    target() { return { x, z, label: s.label.replace(/^Punch /, '') }; },
    dispose() { g.interact.remove(it); },
  };
}

// ------------------------------------------------------------------ a cratefall on demand, its spilled cells, its crate
function signalDrop(c: StepCtx, zone: ZoneEvents | null, board: Target, time: number): Ctl {
  wholeSteps(c);
  const g = c.g, f = fieldSave(g);
  // An incomplete call can't have a spill or a paid crate. Clear orphaned
  // downstream counters before a re-signal could complete a damaged save.
  const progress = g.quests.progress(c.q);
  if (progress[2]) c.reset(0, 2);
  if (progress[1]) c.reset(0, 1);
  delete f.drop;
  let pending = 0, disposed = false;
  const bind = (e: CrateEvent) => {
    if (disposed || c.prog() || e !== zone?.ev || e.band.id !== c.q.band) return;
    delete c.mem.retryLabel;
    f.drop = { serial: e.serial, world: g.state.world, x: e.x, z: e.z,
      phase: e.phase === 'inbound' ? 'inbound' : 'landed', left: time, mask: 0 };
    c.bump();
    g.state.save();
  };
  // callPass can wait for the ship already overhead (a full crossing is 63.3s).
  // Its aim is chosen at departure. A trip elsewhere must not claim that district's drop.
  const off = zone?.on.on('start', (e) => {
    if (!pending || e !== zone.ev) return;
    pending = 0;
    if (e.band.id === c.q.band) bind(e);
    else g.hud.toast('Wrong freight line', 'warn', 'Signal again at Last Light when the lane clears. No charge.');
  });
  const occupied = () => {
    const e = zone?.ev;
    return e && e.phase !== 'opened' && e.phase !== 'expired' ? e : null;
  };
  const busy = () => {
    const e = occupied();
    return e && (e.band.id !== c.q.band || e.phase === 'revealing');
  };
  const enabled = () => !disposed && !pending && !c.prog() && !busy() && !g.player.dead;
  const it = g.interact.add({
    id: `fq_${c.q.id}_call`, pos: new THREE.Vector3(board.x, ground(g, board.x, board.z) + 1, board.z),
    radius: 3, icon: 'star', priority: 4, label: c.mem.retryLabel ? 'Signal again · free' : 'Signal the freighter', enabled,
    onUse() {
      if (!enabled()) return;
      if (!g.cratefall || !zone) { g.hud.toast('No freighter tonight', 'warn', 'The sky lane is closed'); return; }
      const e = occupied();
      // A live Arc Field crate is eligible only by an explicit signal, including a retry after burnout.
      if (e) { bind(e); g.hud.toast('Arc Field drop marked', 'quest', 'That one will do'); return; }
      pending = 68;
      g.cratefall.callPass();
      g.sfx('beacon_lit'); g.hud.toast('Signal sent', 'quest', 'Watch the sky over Arc Field');
    },
  });
  return {
    update(dt) {
      if (pending && (pending -= dt) <= 0) {
        pending = 0;
        g.hud.toast('Signal missed', 'warn', 'Signal again at Last Light. No charge.');
      }
    },
    target: () => pending ? { ...board, label: 'Signal sent · stay in Arc Field' }
      : busy() ? { ...board, label: 'Signal when the lane clears' } : board,
    dispose() { disposed = true; off?.(); g.interact.remove(it); },
  };
}

// The crate's surveyed clearing is smaller than the spill. Keep each cell
// in its own sector and prefer ground clear of switchgear as well as solids.
function cellSpot(g: Game, a: DropAttempt, k: number) {
  // Split the usual three guard posts instead of dropping a cell under each robot.
  const angle = k * (Math.PI * 2 / 3) + 1.25;
  const ctx = (g as Game & { dressing?: { ctx: Ctx } }).dressing?.ctx;
  let fallback;
  for (const r of [6 + k * 1.5, 5, 4, 3]) for (const offset of [0, .42, -.42]) {
    const x = a.x + Math.cos(angle + offset) * r, z = a.z + Math.sin(angle + offset) * r, y = ground(g, x, z);
    if (g.terrain.slope(x, z) >= .4 || g.ground.check(x, y + .08, z) !== 'ok') continue;
    const point = { x, z, y: y + .34 };
    if (!ctx) return point;
    if (ctx.info.pylons.some(p => flat(p.x, p.z, x, z) <= 2.8)) continue;
    if (ctx.free(x, z, .7, false)) return point;
    fallback ??= point;
  }
  if (fallback) return fallback;
  // The four cardinal points are surveyed by ZoneEvents.bare.
  const x = a.x + [2.2, -2.2, 0][k], z = a.z - (k === 2 ? 2.2 : 0);
  return { x, z, y: ground(g, x, z) + 0.3 };
}

// Bright glass for the night shift, contrasting collars for the sunlit yard.
// All three pickups share one draw and the world's existing material.
function powerCells() {
  const cell = new Geo();
  cell.mat(0x56ffae, T.FLAT, 1.65).cyl(.17, .17, .4);
  for (const end of [-1, 1]) {
    cell.mat(0x303d45, T.METAL).cyl(.2, .2, .07, 12, { at: [0, end * .22, 0] });
    cell.mat(0xf7ba60, T.BRASS).cyl(.205, .205, .026, 12, { at: [0, end * .2, 0] });
  }
  for (const x of [-.075, .075]) cell.cyl(.036, .046, .058, 8, { at: [x, .28, 0] });
  const mesh = new THREE.InstancedMesh(cell.build(), worldMat(), 3);
  mesh.name = 'drop-zone-cells';
  return mesh;
}

export function drop(c: StepCtx, s: S<'drop'>, boardAt: [number, number]): Ctl {
  const g = c.g, f = fieldSave(g);
  const zone = (g as Game & { living?: Living }).living?.events ?? null;
  const board = { x: boardAt[0], z: boardAt[1], label: 'Last Light board' };
  const time = (c.q.steps.find((step) => step.t === 'drop' && step.part === 'cells') as S<'drop'>).time;
  if (s.part === 'call') return signalDrop(c, zone, board, time);

  let active = true;
  const retry = (reason?: string) => {
    if (!active) return;
    active = false;
    delete f.drop;
    c.mem.retryLabel = true;
    c.reset(0, 2); c.reset(0, 1); c.reset(0, 0);
    const sub = 'Signal again at Last Light. No charge.';
    if (reason) c.fail(reason, sub, true);
    else g.hud.toast('Drop signal lost', 'quest', sub);
    g.state.save();
  };
  const a = f.drop, progress = g.quests.progress(c.q);
  // Counts in old saves don't identify the cells. Never manufacture a pickup
  // order or silently attach a lost signal to the next delivery.
  if (!a || !a.serial || typeof a.serial !== 'string' || a.world !== g.state.world ||
      !Number.isFinite(a.x) || !Number.isFinite(a.z) || bandAt(a.x, a.z)?.id !== c.q.band ||
      !['inbound', 'landed', 'opened'].includes(a.phase) || !(Number.isFinite(a.left) && a.left > 0 && a.left <= time) ||
      !Number.isInteger(a.mask) || a.mask < 0 || a.mask > 7 || (a.phase === 'inbound' && a.mask !== 0) ||
      (a.phase === 'opened' && (!g.state.flag('evt_cratefall') || (zone?.ev?.serial === a.serial && zone.ev.phase !== 'opened'))) ||
      (a.mask & 1) + ((a.mask >> 1) & 1) + (a.mask >> 2) !== progress[1] || progress[2] !== 0) {
    retry();
    return { update() {}, target: () => board, dispose() {} };
  }

  const matches = (e: CrateEvent | null | undefined) => e?.serial === a.serial && e.band.id === c.q.band && e.x === a.x && e.z === a.z;
  // ZoneEvents restores a landed crate without another land signal. An opened
  // crate leaves traffic entirely, but its uncollected cells still have a clock.
  const sync = () => {
    if (!active || a.phase === 'opened') return;
    const e = zone?.ev;
    if (!e || !matches(e)) { retry(); return; }
    if (e.phase === 'expired') { retry('The freighter took the drop back'); return; }
    if (e.phase === 'opened') a.phase = 'opened';
    else if (e.phase !== 'inbound') a.phase = 'landed';
  };
  // The reward can trigger a level-up save before the public open event. Record
  // the receipt inside that transaction, even if this is still the cells step.
  const off = g.state.events.on('flag', ({ key }) => {
    if (key === 'evt_cratefall' && zone?.ev?.phase === 'opened' && matches(zone.ev)) sync();
  });
  const cells: Interactable[] = [];
  let mesh: THREE.InstancedMesh | null = null;
  const spill = () => {
    mesh = powerCells();
    mesh.count = 0;
    const m4 = new THREE.Matrix4();
    for (let k = 0; k < 3; k++) {
      const bit = 1 << k;
      if (a.mask & bit) continue;
      const { x, y, z } = cellSpot(g, a, k);
      mesh.setMatrixAt(mesh.count++, m4.makeRotationZ(0.6 + k).setPosition(x, y, z));
      const enabled = () => active && !g.player.dead && !(a.mask & bit) &&
        (a.phase === 'opened' || (matches(zone?.ev) && zone?.ev?.phase !== 'expired'));
      const it = g.interact.add({
        id: `fq_${c.q.id}_cell${k}`, pos: new THREE.Vector3(x, y + 0.3, z), radius: 2.4, icon: 'bolt', priority: 4,
        label: 'Grab the power cell', enabled,
        onUse() {
          if (!enabled() || !mesh) return;
          a.mask |= bit;
          g.interact.remove(it);
          // Compact the draw slots without changing any pickup's identity.
          const slot = cells.indexOf(it), last = --mesh.count;
          cells[slot] = cells[last]; cells.pop();
          mesh.getMatrixAt(last, m4); mesh.setMatrixAt(slot, m4); mesh.instanceMatrix.needsUpdate = true;
          g.sfx('collectible'); c.bump(); g.state.save();
        },
      });
      cells.push(it);
    }
    g.scene.add(mesh);
  };
  return {
    update(dt) {
      sync();
      if (!active || a.phase === 'inbound') return;
      if (s.part === 'open') {
        if (a.phase === 'opened') { active = false; delete f.drop; c.bump(); g.state.save(); }
        return;
      }
      if (a.mask === 7) return;
      if (!mesh) spill();
      a.left -= playDt(g, dt);
      if (a.left <= 0) { retry('The cells burned out'); return; }
      c.save();
      g.state.events.emit('contentCue', { id: 'countdown', key: c.key, left: a.left });
      g.hud.setTimer('Cells burning out', `${Math.ceil(a.left)}s`, `${c.prog()}/3 grabbed`);
      for (const { pos } of cells) if (Math.random() < dt * 5) g.fx.emit(pos, { count: 1, speed: [0.3, 0.8], up: 2.5, life: [0.5, 0.9], size: [0.1, 0.16], color: 0x7dffb0, glow: 4, gravity: -1, radius: 0.2 });
    },
    target() {
      if (!active) return board;
      const p = pl(g);
      let cell: THREE.Vector3 | undefined;
      for (const { pos } of cells) {
        if (!cell || flat(p.x, p.z, pos.x, pos.z) < flat(p.x, p.z, cell.x, cell.z)) cell = pos;
      }
      return cell ? { x: cell.x, z: cell.z, label: 'Power cell' } : { x: a.x, z: a.z, label: 'Supply drop' };
    },
    busy: () => active && s.part === 'cells' && a.phase !== 'inbound' && a.mask !== 7,
    dispose() {
      active = false; off();
      for (const it of cells) g.interact.remove(it);
      if (mesh) { g.scene.remove(mesh); mesh.dispose(); mesh.geometry.dispose(); }
    },
  };
}

// ------------------------------------------------------------------ photo from a vantage
export function photo(c: StepCtx, s: S<'photo'>): Ctl {
  const g = c.g, [vx, vz] = s.vantage;
  let hold = 0, cool = 0;
  const sight = new ScopeHint(g, 'Foreman 7');
  const flash = (m: Mob) => { g.sfx('ui_tap'); g.fx.ring({ x: m.pos.x, y: m.pos.y + 0.3, z: m.pos.z }, 3.5, 0xffffff, 0.35, 4); };
  return {
    update(dt) {
      if (!playDt(g, dt)) { sight.hide(); return; }
      cool -= dt;
      beckon(g, vx, vz, 0xff9ad9, s.r * 0.6, g.time);
      const p = pl(g);
      if (flat(p.x, p.z, vx, vz) > s.r) { sight.hide(); hold = 0; return; }
      const slot = g.mobs.jobElite(s.elite), m = slot?.mob;
      const fp = eye(g);
      if (!m?.alive || cool > 0) { sight.hide(); hold = 0; return; }
      if (!fp) { sight.show(m.pos); hold = 0; return; }
      if (m.aggro) { hold = 0; cool = 6; sight.hide(); c.fail('He saw the lens', 'Wait for him to settle, then try again'); return; }
      _d.set(m.pos.x, m.pos.y + m.height * 0.6, m.pos.z);
      if (off(_d) > 0.1 || _d.distanceTo(_a) > 90) { sight.show(_d); hold = Math.max(0, hold - dt * 2); return; }
      hold += dt;
      sight.show(_d, hold / s.hold);
      if (hold >= s.hold) { hold = 0; flash(m); g.hud.toast('Got him', 'good', 'Photograph filed'); c.bump(); }
    },
    target() { return { x: vx, z: vz, label: 'Vantage', r: s.r }; },
    dispose() { sight.dispose(); },
  };
}

export type { RobotKind };
export { PAL, DOWN };
