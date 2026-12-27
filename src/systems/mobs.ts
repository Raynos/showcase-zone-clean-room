import { drawWelderPlume } from '../gfx/vfx/welder-plume';
import * as THREE from 'three';
import { TAU, angleDiff, clamp, clamp01, damp, dampAngle, lerp, rand } from '../core/util';
import { VARIANT, enemyDamage, enemyHp, killScrip, mobKillXp } from '../data/balance';
import { SPAN } from '../data/rescue';
import { CAMPS, ELITE_SPAWN_ROOM, ELITES, ENEMIES, type AttackDef, type CampDef, type EliteDef, type EnemyDef } from '../data/enemies';
import type { RobotKind, RobotPose, RobotRig, RobotVariant } from '../entities/robots/types';
import type { Game } from '../game';
import type { Telegraph } from '../gfx/fx';
import { inTown } from '../world/layout';
import { clearDrops, dropBetween, skirtDrop, type DropCover } from '../world/vista/drop-cover';
import { SP } from '../gfx/fx';
import { wardenSweep } from '../gfx/vfx/tells';
import { RAY_WORLD } from '../core/physics';
import type { HitInfo, Hittable } from './combat';
import { Statuses, applyStatus, tickStatus } from './status';
import { ROLL_PROTECTION } from '../data/moves';
import { BREAK, TELE_RED, threatMul } from '../data/enemies';
import { makeMech, type Mech } from './mechanics';
import { WindupArrows } from './warn';
import { Finishers } from './finisher';
import { SHIELD_ARC, SHIELD_FRONT, roleFor, type RoleDef } from '../data/shooter-roles';

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _d = new THREE.Vector3(), _c = new THREE.Color();
type MState = 'spawn' | 'idle' | 'chase' | 'windup' | 'active' | 'recover' | 'stagger' | 'stun' | 'broken' | 'return' | 'dead';
/** A broken robot takes this much more damage. */
export const BROKEN_TAKEN = 1.4;
const NO_FX: string[] = [];

/** A run's modifiers on a robot (Mob.run): damage taken, stagger taken, the signature mechanic's pace, the rule. */
export interface RunMods { taken: number; poise: number; trick: number; rule: string }
export interface MobOpts {
  level: number; variant?: RobotVariant; x: number; z: number; y?: number; elite?: EliteDef; name?: string;
  camp?: Camp; slot?: number; hpMul?: number; dmgMul?: number; scale?: number; noLoot?: boolean; aggro?: boolean;
  /** fixed floor height (interiors); otherwise terrain */
  floor?: number; leash?: number; xpMul?: number;
}
interface Wave { x: number; y: number; z: number; r: number; max: number; speed: number; dmg: number; tele: Telegraph; hit: boolean; color: number; owner: Mob; note?: DamageNote }
export interface DamageNote { cause: string; avoid: string }
interface Pending { t: number; fn: () => void; owner: Mob | null }

let NEXT_ID = 1;
/** when and where the word BROKEN was last put up: one sweep that breaks several robots says it once, not in a stack */
const BROKEN_SAID = { t: -9, x: 0, z: 0 };
/**
 * When a robot stops fighting (docs/COMBAT.md, "Leash and reset"). It is tied to its home, not to the
 * player: it chases while it is within its leash of home, which stretches by LEASH_HURT (times, plus
 * LEASH_ADD m) for ANGRY s after each hit. Past that it falls back home on guard (taking GUARD of the
 * damage) and stays on guard there while the player is out of its reach; ranged robots hold the edge
 * and keep shooting first. It truly resets only when the player has left the area (GIVE_UP m beyond
 * the leash, from home) or been out of sight for LOST s, and it has not been hit for ANGRY s; then it
 * mends MEND of its health a second, visibly, with the "Mending" mark.
 */
const GIVE_UP = 30, ANGRY = 8, LOST = 9, LEASH_HURT = 1.6, LEASH_ADD = 12, GUARD = 0.25, MEND = 0.07;
const WALK_NORMAL = Math.cos(34 * Math.PI / 180), _face = new THREE.Vector3();
const _eye = new THREE.Vector3(), _sight = new THREE.Vector3(), _steer = new THREE.Vector3();
const POST_SLOPE = .085;
// 22.5° increments. Positive offsets continue the previous turn.
const HOME_FAN = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5];
const HOME_DETOUR = [0, 1, 2, 3, 4, 5, 6, 7, -1, -2, -3, -4, -5];

/** A camp can straddle the cut edge of the map. Walk downhill to the
 * apron below a bad roll. A small fan finds an exit from a flat ledge.
 * This search runs on spawn only and takes no further rolls from the AI. */
function groundPost(terrain: Game['terrain'], p: THREE.Vector3) {
  const safe = (x:number,z:number) => x >= 12.5 && x <= 247 && Math.abs(z) <= 247 &&
    terrain.slope(x,z) <= POST_SLOPE && terrain.reachable(x,z);
  if (safe(p.x,p.z)) return;
  terrain.normal(p.x,p.z,_face);
  const heading = Math.atan2(_face.x,_face.z);
  for (let r=1.25; r<=30; r+=1.25) for (let i=0;i<12;i++) {
    const a = heading + (i%2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/6;
    const x = p.x + r*Math.sin(a), z = p.z + r*Math.cos(a);
    if (safe(x,z)) { p.set(x, terrain.h(x,z), z); return; }
  }
}

/** Gatecrasher can hatch beside the quarry face. Shorten an obstructed
 * throw first, then fan along the wall, keeping each hatchling near its
 * own socket. The shield must never depend on a mite on a higher ledge. */
function broodPost(g: Game, mother: Mob, yaw: number, reach: number, p=mother.pos) {
  const t = g.terrain;
  for (let i = 0; i <= 16; i++) {
    const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
    for (let r = reach; r >= mother.radius + .4; r -= .7) {
      const x = p.x + r * Math.sin(a), z = p.z + r * Math.cos(a), y = t.h(x,z);
      if (Math.abs(p.y - y) > 1.6 || t.slope(x,z) > .15 || !t.reachable(x,z)) continue;
      if (!g.ground.overlaps(x,y,z)) return { x,z };
    }
  }
  return { x:p.x, z:p.z };
}

export class Mob implements Hittable {
  id = NEXT_ID++;
  def: EnemyDef; kind: RobotKind; variant: RobotVariant; level: number; name: string;
  elite: EliteDef | null; camp: Camp | null;
  hp: number; maxHp: number; dmg: number;
  pos = new THREE.Vector3(); yaw = 0; vx = 0; vz = 0; knockX = 0; knockZ = 0;
  home = new THREE.Vector3();
  rig: RobotRig; radius: number; height: number; scale: number;
  pose: RobotPose = { time: 0, speed: 0, action: 'spawn', t: 0, aimYaw: 0, aimPitch: 0, charge: 0, damage: 0, phase: 1 };
  state: MState = 'spawn'; stT = 0;
  atk: AttackDef | null = null; attacks: AttackDef[]; private cds = new Map<string, number>(); private gcd = 1;
  private tele: Telegraph | null = null;
  private lockYaw = 0; private locked = false; private aimPt = new THREE.Vector3();
  private fired = 0; private tick = 0; private startPos = new THREE.Vector3();
  alive = true; private exposed = true; aggro = false;
  /** The walls keep yard fire out and prevent targeting the yard from a safe court. */
  get targetable() { return this.exposed && !(this.floor === null && this.mobs.sealed); }
  set targetable(value: boolean) { this.exposed = value; }
  downAdvice?: (id: string) => string;
  /** A delayed attack can land while this robot is already preparing a different move. */
  get damageNote(): DamageNote | undefined {
    if (!this.downAdvice) return;
    const id = this.atk?.id;
    return { cause: `${this.name} L${this.level}${id ? ' (' + id + ')' : ''}`, avoid: this.downAdvice(id ?? '') };
  }
  flash = 0; private poiseDmg = 0; private poiseT = 0;
  private wanderT = 0; private wanderX = 0; private wanderZ = 0; private strafe = 1; private strafeT = 0;
  floor: number | null; leash: number; hover: number; lift = 0;
  phase = 1; invuln = false; noLoot: boolean; xpMul: number;
  private avoidT = 0; private avoid = 0;
  private homeTurn = 0; private homeTurnT = 0;
  private homeGap = Infinity; private homeProgress = 0;
  private homeBearing: number | null = null;
  /** seconds the player has been out of the area (outdoors); seconds since the player last hurt this robot */
  private farT = 0; hurtT = 99;
  /** true after a real reset while health comes back (the "Mending" mark) */
  mending = false;
  /** hooks for boss scripting */
  onPhase: ((p: number) => void) | null = null;
  onDeath: (() => void) | null = null;
  /** Encounter-owned health floor, shared by weapon hits and burning. */
  damageFloor: (() => number) | null = null;
  hpBars = 1;
  dmgTakenMul = 1;
  /** shock, burn, jam */
  status = new Statuses();
  /** status icons for the plate and target frame (reused array) */
  fxList: string[] = [];
  /** stagger meter, in damage points; breaks the robot at `staggerCap` */
  private stag = 0; private stagIdle = 0;
  /** after a break, elites and bosses cannot be broken (or stunned) again for this long */
  breakImmune = 0; private brokenDur = 0;
  private finishShown = false;
  /** line of sight to the player, refreshed a few times a second */
  private seesT = 0; private seesV = false; private blindT = 0;
  /** melee packs come at the player from different sides */
  private flank = 0;
  private approachT = 0;
  private poseHold = 0;
  private recoilX = 0; private recoilZ = 0; private recoilT = 1;
  /** Hold just this rig at contact. Never hide an incoming tell. */
  holdPose(seconds: number) { this.poseHold = Math.max(this.poseHold, seconds); }
  /** elite signature mechanic, if any */
  mech: Mech | null = null;
  /** stagger damage multiplier (elite armour) */
  poiseMul = 1;
  /** damage taken while stunned by a trick (vented, unhorsed, dazed, reloading); back to 1 when it stands */
  stunTaken = 1;
  /** a heat glow over the body (0..1, Overheat) */
  heatGlow = 0;
  /** lying as if dead (Lucky Lid) */
  fakeDead = false;
  /** seconds a finisher is offered whatever its health or class (a perfect-dodge counter broke it) */
  freeFinish = 0;
  /**
   * A run's modifiers (overtime, systems/overtime/): a layer of its own on top of everything the
   * encounter scripts set (`poiseMul`, `dmgTakenMul`, phase changes), so neither overwrites the other.
   * `trick` speeds the signature mechanics' clocks (2 = twice as often). Set once, with applyRun().
   */
  run: RunMods = { taken: 1, poise: 1, trick: 1, rule: '' };
  /** height a flyer holds above its feet in the shooter stance (data/shooter-roles.ts) */
  fly = 0;
  private roleDef: RoleDef | null | undefined; private roleAtk: AttackDef[] | null = null; private laneL = 0;
  /** What this robot does against a player holding a ranged weapon; null in the melee stance and for bosses. */
  get role(): RoleDef | null {
    if (this.mobs.game.combat.stance !== 'shooter' || this.isBoss) return null;
    if (this.roleDef === undefined) this.roleDef = roleFor(this.kind, this.id);
    return this.roleDef;
  }
  /**
   * The share of a player shot's damage that gets through: a shield's front turns aside all but
   * SHIELD_FRONT of it, unless the shot found a weak point. (dx, dz): from the shooter toward the robot.
   */
  shotMul(dx: number, dz: number, weak: boolean): number {
    if (weak || this.role?.role !== 'shield' || this.state === 'broken' || this.state === 'stun') return 1;
    const l = Math.hypot(dx, dz) || 1;
    // the robot's forward against the way back to the shooter
    const front = -(Math.sin(this.yaw) * dx + Math.cos(this.yaw) * dz) / l;
    return front > Math.cos(SHIELD_ARC) ? SHIELD_FRONT : 1;
  }

  constructor(public mobs: Mobs, kind: RobotKind, o: MobOpts) {
    const g = mobs.game;
    this.def = ENEMIES[kind]; this.kind = kind; this.variant = o.variant ?? 'normal'; this.level = o.level;
    this.elite = o.elite ?? null; this.camp = o.camp ?? null;
    const V = VARIANT[this.variant];
    this.name = o.name ?? o.elite?.name ?? (V.title && this.variant !== 'elite' ? `${V.title} ${this.def.name}` : this.def.name);
    if (this.standIn) this.name = 'Stand-in · ' + this.name;
    const bossy = !!this.def.boss;
    this.maxHp = Math.round(enemyHp(o.level) * this.def.hp * (bossy ? 1 : V.hp) * (o.hpMul ?? 1));
    this.hp = this.maxHp;
    this.dmg = enemyDamage(o.level) * this.def.dmg * (bossy ? 1 : V.dmg) * (o.dmgMul ?? 1) * threatMul(kind, o.level, bossy);
    this.scale = o.scale ?? o.elite?.scale ?? (bossy ? 1 : V.scale);
    this.rig = g.makeRobot(kind, {
      variant: this.variant, scale: this.scale,
      groundAt: (kind === 'mite' || kind === 'pallet' || kind === 'welder' || kind === 'foreman') && o.floor == null ? (x, z) => g.terrain.h(x, z) : undefined,
    });
    this.radius = this.rig.radius; this.height = this.rig.height;
    this.hover = 0;
    this.floor = o.floor ?? null;
    this.pos.set(o.x, o.y ?? (this.floor ?? g.terrain.h(o.x, o.z)), o.z);
    this.home.copy(this.pos);
    this.yaw = rand(0, TAU);
    this.leash = o.leash ?? (o.camp?.def.band === 1 ? 17 : this.def.leash);
    this.noLoot = !!o.noLoot; this.xpMul = o.xpMul ?? 1;
    this.aggro = !!o.aggro;
    this.rig.root.position.copy(this.pos); this.rig.root.rotation.y = this.yaw;
    // yaw first, then the lean the wind-ups and the broken slump put on the whole body
    this.rig.root.rotation.order = 'YXZ';
    this.baseScale.copy(this.rig.root.scale);
    g.scene.add(this.rig.root);
    this.rig.update(0, this.pose);
    this.flank = (this.id % 2 ? 1 : -1) * rand(0.5, 1.1);
    const post = this.camp?.def.posts?.[o.slot ?? -1];
    if (post && this.camp?.def.band===1) this.flank = -Math.sign(post[1]) * Math.abs(this.flank);
    this.mech = makeMech(this, o);
    this.attacks = this.mech?.extra.length ? [...this.def.attacks, ...this.mech.extra] : this.def.attacks;
    // The first mite in a field pack closes to bite. Its flankers can leap
    // over it. A player can sidestep the landing but has to turn for the bite.
    if (kind === 'mite' && this.camp?.def.band === 1 && (o.slot===0 || o.slot===undefined && !this.camp.slots[0].mob)) {
      this.attacks = this.attacks.filter(a => a.type === 'melee');
    }
    // Two light cuts can interrupt a charge. One light is enough to hurt
    // the mite, but a heavy is the reliable way to knock it off its line.
    if (this.camp?.def.band === 1 && this.camp.def.hi <= 2) this.poiseMul = .62;
    if (this.mech?.kind === 'brood') this.pose.broodPacked = this.attacks.find(a => a.id === 'unpack')?.count;
  }
  private get brk() { return this.isBoss ? BREAK.boss : this.cls === 'elite' ? BREAK.elite : BREAK.common; }
  /** stagger damage that breaks this robot */
  get staggerCap() { return this.maxHp * this.def.poise * this.brk.cap; }
  get broken() { return this.state === 'broken'; }
  /** Line of sight from the robot's head to the player's chest through world geometry, cached briefly. */
  sees(): boolean {
    // just back up after a death: nothing notices the player for a few seconds (systems/combat.ts graceT)
    if (this.mobs.game.combat.graceT > 0) return false;
    if (this.seesT > 0) return this.seesV;
    this.seesT = 0.2 + Math.random() * 0.1;
    const g = this.mobs.game, pl = g.player;
    _v.set(this.pos.x, this.pos.y + this.lift + this.fly + Math.max(0.6, this.height * 0.8), this.pos.z);
    _d.set(pl.pos.x, pl.pos.y + 1.2, pl.pos.z).sub(_v);
    const len = _d.length();
    if (len < 2) return (this.seesV = true);
    _d.multiplyScalar(1 / len);
    const hit = g.physics.raycast(_v, _d, len - 0.5, RAY_WORLD);
    this.seesV = !hit;
    return this.seesV;
  }
  /** Knock the robot out of what it is doing for `sec` (shock, stuns). Bosses only flinch. */
  interrupt(sec: number) {
    if (!this.alive || this.state === 'dead' || this.state === 'spawn' || this.state === 'broken' || this.state === 'return') return;
    if (this.isBoss) return;
    if (this.state === 'active' && this.atk && (this.atk.type === 'charge' || this.atk.type === 'leap')) return;
    this.endTele(); this.locked = false; this.lift = 0;
    if (this.atk) { this.mobs.release(this); this.atk = null; }
    this.setState('stun'); this.stT = -sec + 0.6;
  }
  /** Damage over time and chain arcs: no flinch, no knockback, no stagger. */
  takeDot(n: number, color: number) {
    if (!this.alive || this.invuln || this.state === 'spawn') return;
    const g = this.mobs.game;
    let dmg = Math.max(1, Math.round(n * this.dmgTakenMul * this.run.taken * (this.state === 'broken' ? BROKEN_TAKEN : 1) * (this.mech?.takenMul(null) ?? 1)));
    if (this.damageFloor) dmg = Math.min(dmg, Math.max(0, this.hp - this.damageFloor()));
    if (!dmg) return;
    this.hp -= dmg;
    if (this.hp <= 0 && this.mech?.cheatDeath()) this.hp = 1;
    if (g.state.d.settings.dmgNumbers) { this.center(_v); g.hud.damage({ x: _v.x + rand(-0.4, 0.4), y: _v.y + this.height * 0.2, z: _v.z + rand(-0.4, 0.4) }, String(dmg), 'dot'); }
    void color;
    if (!this.aggro) { this.aggro = true; this.mobs.alertNear(this); }
    if (this.hp <= 0) { this.hp = 0; this.die(); }
    else this.checkPhase();
  }
  /** The stagger meter is full: the robot slumps, its core opens, and it takes more damage for a few seconds. */
  private breakNow() {
    const g = this.mobs.game, fx = g.fx;
    this.endTele(); this.locked = false; this.lift = 0;
    if (this.atk) { this.mobs.release(this); this.atk = null; }
    this.brokenDur = this.brk.dur * (this.kind === 'titan' ? 1.2 : 1) + (g.state.perk('breakpoint') > 1 ? 1 : 0);
    this.finishShown = false;
    this.stag = this.staggerCap;
    this.setState('broken');
    this.status.t.shock = 0;
    this.center(_v);
    fx.play('robot.break', _v, undefined, 0xffd27a, this.radius, this.height, this.def.colors);
    if (g.time - BROKEN_SAID.t > 0.4 || g.time < BROKEN_SAID.t || Math.hypot(_v.x - BROKEN_SAID.x, _v.z - BROKEN_SAID.z) > 5) {
      BROKEN_SAID.t = g.time; BROKEN_SAID.x = _v.x; BROKEN_SAID.z = _v.z;
      g.hud.damage({ x: _v.x, y: _v.y + this.height * 0.45 + 0.6, z: _v.z }, 'BROKEN', 'crit', undefined, this);
    }
    g.sfx(this.isBoss ? 'boss_slam' : 'enemy_crash', { pos: this.pos, vol: 1 });
    g.cameraRig.shake(this.isBoss ? 0.5 : this.cls === 'elite' ? 0.35 : 0.15);
    if (this.isBoss || this.cls === 'elite') { g.slowMo(0.3, 0.16); g.cameraRig.punch(-3); g.haptic?.(30); }
    g.state.events.emit('mobBreak', { id: this.id, kind: this.kind, elite: this.cls === 'elite', boss: this.isBoss });
    this.mech?.onBreak();
  }
  /** Keep a broken robot down for at least `sec` more (a finisher is landing on it). */
  holdBroken(sec: number) { if (this.state === 'broken') this.brokenDur = Math.max(this.brokenDur, this.stT + sec); }
  get breakLeft() { return this.broken ? Math.max(0, this.brokenDur - this.stT) : 0; }
  /** An elite can cross a quarter health on the very last cut of a break.
   * Give that first lethal offer time to read. Walking back into range
   * cannot refresh it, and the next break has its own opportunity. */
  offerFinish() {
    if (!this.broken || this.finishShown || this.hpFrac > .25 || this.cls !== 'elite') return;
    this.finishShown = true;
    this.holdBroken(1.6);
  }
  /** Break now whatever the meter says (Big Pallet countered out of its ram). */
  forceBreak() { if (this.alive && this.state !== 'broken' && this.state !== 'spawn' && this.state !== 'dead') this.breakNow(); }
  /** what the plate and target frame show: status icons */
  effects(): string[] {
    const guard = this.guarded, mend = this.mending && this.hp < this.maxHp;
    if (!this.status.any && !guard && !mend) return NO_FX;
    const l = this.status.any ? this.status.list(this.fxList) : (this.fxList.length = 0, this.fxList);
    if (guard) l.push('guard');
    if (mend) l.push('mend');
    return l;
  }
  /** falling back to its home or holding it, out of the player's reach: shots do GUARD of their damage */
  get guarded() { return this.aggro && (this.state === 'return' || (this.state === 'idle' && this.holdT > 0)); }
  get standIn() { return !!this.elite && !!this.mobs.game.state.flag('shift_relieved_' + this.elite.id); }
  /** The shift crew stay on the machinery until their replacement is ready.
   * This gates sight aggro only. A hit still pulls the worker immediately. */
  get watchesRoad() {
    if (!this.elite || this.floor !== null || this.aggro) return true;
    // The relief crew keeps the gate open for passing traffic. A rematch
    // still starts on the first hit and uses the full encounter.
    if (this.standIn) return false;
    const st = this.mobs.game.state;
    switch (this.elite.id) {
      case 'slag_boss': return !!st.flag('shift_bypass') || st.d.quests.q_slag?.state === 'done';
      case 'old_reliable': return !this.mobs.game.hooks?.jackTurning?.() &&
        (!!st.flag('shift_props') || st.d.quests.q_reliable?.state === 'done');
      case 'foreman': return !!st.d.quests.q_foreman;
      default: return true;
    }
  }
  /** seconds left of standing guard at home against a player out of reach */
  private holdT = 0;
  /** chasing: the nearest it has got to the player, and seconds without closing in on that */
  private bestD = 1e9; private stuckT = 0;
  /** the furthest any of its attacks reaches, metres */
  private get maxRange() { let r = 0; for (const a of this.attackList()) r = Math.max(r, a.range[1]); return r; }
  /** how far from home this robot will chase right now */
  private get reachLeash() { return this.hurtT < ANGRY ? this.leash * LEASH_HURT + LEASH_ADD : this.leash; }
  get hpFrac() { return this.hp / this.maxHp; }
  get cls() { return this.def.boss ? 'boss' : this.variant === 'elite' || this.variant === 'nightElite' ? 'elite' : this.variant; }
  get isBoss() { return !!this.def.boss; }
  center(out: THREE.Vector3) { return out.set(this.pos.x, this.pos.y + this.lift + this.fly + this.height * (this.kind === 'titan' ? 0.3 : 0.55), this.pos.z); }
  private setState(s: MState) {
    if (s === 'chase' && this.state !== 'chase') { this.bestD = 1e9; this.stuckT = this.approachT = 0; }
    this.state = s; this.stT = 0;
  }
  private endTele() { if (this.tele) { this.mobs.game.fx.endTelegraph(this.tele); this.tele = null; } }
  private ground() { return this.floor ?? this.mobs.game.terrain.h(this.pos.x, this.pos.z); }
  /** Steering can choose a flank that runs straight up the cliff beside a
   * gate. Keep the component along the face, including for a shove from the
   * rest of the pack. Airborne attacks follow their own arc. */
  stepGround(dx: number, dz: number) {
    if (dx === 0 && dz === 0) return;
    const p = this.pos;
    if (this.floor === null && (this.camp || this.kind !== 'drone' && this.fly < .3) && this.lift < .3) {
      const terrain = this.mobs.game.terrain;
      if (terrain.h(p.x + dx, p.z + dz) > p.y + .0001 &&
          terrain.normal(p.x + dx, p.z + dz, _face).y < WALK_NORMAL) {
        const into = dx * _face.x + dz * _face.z;
        if (into < 0) {
          const k = into / (_face.x * _face.x + _face.z * _face.z);
          dx -= _face.x * k; dz -= _face.z * k;
        }
      }
    }
    p.x += dx; p.z += dz;
  }

  /** A straight line back to a post can enter the bank that runs beside
   * the road. Probe a short fan for a walkable tangent before committing
   * to a turn. Only returning ground units need this, five times a second.
   * Near the post, a blocked patrol can keep reversing along the same wall.
   * Once progress stalls, try the whole near side before switching sides. */
  private returnBearing(yaw:number, gap:number, dt:number) {
    if (this.homeTurnT>dt) {
      this.homeTurnT-=dt;
      return this.homeBearing !== null && !this.aggro ? this.homeBearing : yaw+this.homeTurn;
    }
    const g=this.mobs.game, t=g.terrain, p=this.pos;
    const step=Math.min(gap,Math.max(2.4,this.radius+1.6));
    const side=this.homeTurn<0 ? -1 : 1;
    let stalled=false;
    if (this.camp && !this.aggro && gap<this.leash*.5) {
      if (!this.homeTurnT || gap<this.homeGap-.2) {
        this.homeGap=gap;
        this.homeProgress=this.stT;
      }
      // Start a detour only within three probe lengths of the post.
      // Keep the best distance while rounding the obstacle.
      stalled=this.homeGap<3*step && this.stT-this.homeProgress>.5;
    } else this.homeGap=Infinity;
    this.homeTurnT=.2;
    this.homeBearing=null;
    _v.set(p.x,p.y+clamp(this.height*.6,.45,.8),p.z);
    for(const offset of stalled ? HOME_DETOUR : HOME_FAN) {
      const turn=side*offset*Math.PI/8;
      const a=yaw+turn, x=Math.sin(a), z=Math.cos(a);
      let y=p.y, clear=true;
      // A steep lip underfoot can stop stepGround before the first sample.
      for (let j=stalled ? 0 : 1;j<=3;j++) {
        const d=j ? step*j/3 : .1;
        const px=p.x+x*d,pz=p.z+z*d;
        const h=t.h(px,pz);
        if(h>y+.001 && t.normal(px,pz,_face).y<WALK_NORMAL) { clear=false; break; }
        y=h;
      }
      if(!clear) continue;
      _d.set(x*step,y-p.y,z*step);
      const len=_d.length();
      if(g.physics.raycast(_v,_d.divideScalar(len),len,RAY_WORLD)) continue;
      // Hold the tested tangent. Rotating it with the home vector cuts corners.
      if(stalled) this.homeBearing=a;
      this.homeTurn=turn;
      return a;
    }
    this.homeTurn=0;
    return yaw;
  }

  /** 0..1 of the stagger meter: what the target frame draws under the health bar. Empty while immune after a break. */
  get staggerFrac() { return this.breakImmune > 0 && this.state !== 'broken' ? 0 : Math.min(1, this.stag / this.staggerCap); }
  takeHit(h: HitInfo): number {
    if (!this.alive || this.invuln || this.state === 'spawn' || (this.floor === null && this.mobs.insideCourt)) return 0;
    const g = this.mobs.game;
    const mechMul = (this.mech ? this.mech.takenMul(h) : 1) * (this.summoner?.mech?.larvaMul(h) ?? 1);
    let dmg = Math.max(1, Math.round(h.dmg * this.dmgTakenMul * this.run.taken * mechMul * (this.state === 'broken' ? BROKEN_TAKEN : this.state === 'stun' ? this.stunTaken : 1)));
    if (this.guarded) dmg = Math.max(1, Math.round(dmg * GUARD));
    else if (this.state === 'return') dmg = Math.max(1, Math.round(dmg * 0.2));
    if (this.damageFloor) dmg = Math.min(dmg, Math.max(0, this.hp - this.damageFloor()));
    if (!dmg) return 0;
    this.hurtT = 0; this.mending = false;
    if (this.camp?.def.band === 1 && this.camp.def.lo === 1) {
      this.mobs.answerHit();
      this.gcd = Math.min(this.gcd, .25);
    }
    this.hp -= dmg;
    // A brief edge response leaves the livery and the moving joints readable.
    this.flash = this.isBoss ? 0.18 : this.variant === 'elite' || this.variant === 'nightElite' ? 0.28 : 0.38;
    if (!this.aggro) { this.aggro = true; this.mobs.alertNear(this); }
    this.farT = 0; this.blindT = 0;   // being shot at keeps a mob interested however far off the shooter stands
    if (this.state === 'idle' && this.holdT <= 0) this.setState('chase');
    // knockback (bosses barely budge; a broken robot is a sack)
    const kb = h.knock * (this.isBoss ? 0.06 : this.variant === 'elite' || this.variant === 'nightElite' ? 0.35 : 1) * (this.state === 'broken' ? 0.4 : 1);
    this.knockX += h.dirX * kb; this.knockZ += h.dirZ * kb;
    // Spring on the chassis, separate from collision push. A heavy creates a
    // longer, deeper compression. The Titan's feet remain bolted to the deck.
    const impulse = (h.heavy ? 0.34 : h.crit ? 0.23 : 0.14) /
      (this.isBoss ? 7 : this.cls === 'elite' ? 2.6 : Math.max(0.8, this.radius));
    this.recoilT = 0;
    this.recoilX = h.dirX * impulse; this.recoilZ = h.dirZ * impulse;
    const tough = this.isBoss || this.cls === 'elite';
    // the stagger meter: heavies, breakers and counters fill it fastest; it drains when the robot is left alone
    if (this.state !== 'broken' && this.breakImmune <= 0) {
      this.stag += dmg * (h.poise ?? 1) * (h.heavy ? 1.15 : 1) * this.poiseMul * this.run.poise * (this.mech ? this.mech.poiseMul(h) : 1);
      this.stagIdle = 0;
    }
    if (h.status) applyStatus(this, h.status, g.state.attackPower);
    const interruptible = this.state === 'chase' || this.state === 'windup' || this.state === 'recover' || this.state === 'idle';
    if (this.hp <= 0 && this.mech?.cheatDeath()) { this.hp = 1; this.mech.onHit(h, dmg); return dmg; }
    if (this.hp <= 0) { this.hp = 0; this.die(); return dmg; }
    if (this.state !== 'broken' && this.breakImmune <= 0 && this.stag >= this.staggerCap) this.breakNow();
    else if (h.stun && !this.isBoss && this.state !== 'broken') {
      // hard stuns: full on commons; diminishing on elites, and none at all just after a break
      const k = this.breakImmune > 0 && tough ? 0 : this.status.drMul('stun', tough);
      if (k > 0) this.interrupt(h.stun * k);
      else if (tough) this.mobs.resist(this);
    }
    // commons flinch from a heavy; elites commit to a wind-up once it has started: they have to be dodged
    else if (h.heavy && !tough && interruptible) { this.endTele(); this.locked = false; if (this.atk) { this.mobs.release(this); this.atk = null; } this.setState('stagger'); }
    this.mech?.onHit(h, dmg);
    this.checkPhase();
    return dmg;
  }

  private checkPhase() {
    if (this.def.boss && this.kind !== 'foreman') {
      const want = this.hp / this.maxHp < 0.34 ? 3 : this.hp / this.maxHp < 0.67 ? 2 : 1;
      if (want > this.phase) { this.phase = want; this.onPhase?.(want); }
    }
  }

  private powerDown() {
    this.alive = false; this.targetable = false;
    this.endTele();
    this.setState('dead');
  }

  private die() {
    this.powerDown();
    this.summoner?.mech?.lostLarva();
    // The shield falls with one larva still alive. When its generator
    // dies, finish that fight too. A disconnected larva plays its death
    // pose but never awards a free kill, loot or XP.
    if (this.mech?.kind === 'brood') for (const child of this.mobs.list) {
      if (child.summoner !== this || !child.alive) continue;
      child.powerDown();
      child.hp = child.lift = 0;
      child.aggro = false; child.atk = null;
      this.mobs.release(child);
    }
    this.mobs.onKill(this);
  }

  /** Called each frame while within simulation range. */
  update(dt: number) {
    const g = this.mobs.game, pl = g.player;
    this.stT += dt;
    this.pose.time += dt;
    this.flash = Math.max(0, this.flash - dt * 7);
    // the stagger meter drains once the robot has been left alone for a moment
    this.stagIdle += dt;
    if (this.state !== 'broken' && this.stagIdle > 2.2 && this.stag > 0) this.stag = Math.max(0, this.stag - this.staggerCap * 0.14 * dt);
    if (this.breakImmune > 0) this.breakImmune -= dt;
    if (this.freeFinish > 0) this.freeFinish -= dt;
    if (this.state !== 'stun') { this.stunTaken = 1; this.fakeDead = false; }
    this.seesT -= dt;
    tickStatus(this, dt);
    if (!this.alive && this.state !== 'dead') return;
    // Losing aggro alone does not stop a committed beam or a locked wind-up.
    if (this.mobs.sealed && this.floor === null && (this.state === 'windup' || this.state === 'active')) {
      this.endTele(); this.locked = false; this.lift = 0;
      this.mobs.release(this); this.atk = null; this.setState('return');
    }
    this.mech?.update(dt);
    this.gcd -= dt;
    for (const [k, v] of this.cds) if (v > 0) this.cds.set(k, v - dt);
    this.pose.damage = 1 - this.hp / this.maxHp;
    const px = pl.pos.x - this.pos.x, pz = pl.pos.z - this.pos.z;
    const dist = Math.hypot(px, pz);
    const toPlayer = Math.atan2(px, pz);
    // the town is a safe zone: nothing out in the yard hunts a player who is inside it
    const outdoors = this.floor === null;
    // nor does it hunt one inside an instanced fight (the gauntlet's courts, the Long Shift, an interior)
    const hostile = !pl.dead && this.mobs.playerHostile && !(outdoors && (inTown(pl.pos.x, pl.pos.z) || this.mobs.sealed));
    const canSee = hostile && Math.abs(pl.pos.y - this.pos.y) < (this.isBoss ? 40 : 9);
    const opening = this.camp?.def.band === 1;
    const standDown = !!this.camp && (this.mobs.namedFight || this.mobs.rescuing && this.camp.def.band===2);
    const onPost = !standDown && (!opening || this.mobs.nearCamp === this.camp) && this.watchesRoad;
    let wantVx = 0, wantVz = 0, face: number | null = null;
    this.hurtT += dt;
    // where the player stands against this robot's home: inside its reach, or out of it
    const phd = Math.hypot(pl.pos.x - this.home.x, pl.pos.z - this.home.z), inReach = canSee && phd < this.reachLeash - 2;
    if (this.aggro && this.state !== 'dead' && this.state !== 'spawn') {
      // a real reset: the player is gone (dead, in town, left the area, or long out of sight) and has stopped hurting it
      const angry = this.hurtT < ANGRY;
      const seen = hostile && (this.isBoss || !outdoors || this.sees());
      this.blindT = seen ? 0 : this.blindT + dt;
      // a player up a ledge it cannot climb counts as out of the area once they stop shooting
      this.farT = outdoors && !angry && (phd > this.leash + GIVE_UP || !canSee) ? this.farT + dt : 0;
      const offDuty = standDown ? !angry : opening && !onPost && this.hurtT > 1.5;
      if (!hostile || offDuty || this.farT > 4 || (this.blindT > LOST && !angry)) {
        this.aggro = false; this.farT = 0; this.blindT = 0; this.holdT = 0; this.mending = true;
        if ((opening || standDown) && this.state === 'windup') {
          this.endTele(); this.locked = false; this.atk = null;
          this.mobs.release(this); this.setState('return');
        }
        if (this.state === 'chase' || this.state === 'idle') this.setState('return');
      }
    }
    if (this.mending && this.hp < this.maxHp && !this.aggro && this.alive && this.rig.root.visible && Math.random() < dt * 5) {
      // mending: a slow rise of green sparks, so a robot getting its health back reads at a glance
      this.mobs.game.fx.emit(this.center(_v), { count: 1, speed: [0.3, 0.8], up: 1.2, life: [0.6, 1], size: [0.08, 0.14], color: 0x7dffb0, glow: 3, gravity: -2, sprite: SP.STAR, radius: this.radius * 0.8 });
    }
    this.pose.sweepYaw = undefined;
    const jamK = this.status.moveMul;
    let turn = this.def.turn * jamK;
    // A mite can catch a jog inside its own yard. Once in striking distance
    // it plants its feet for a readable windup. Sprinting out of its territory still works.
    const pursuit = this.kind === 'mite' && outdoors && inReach && pl.speed2d > 3.5 && this.state === 'chase'
      ? 1 + 0.54 * clamp01((dist - 5) / 3) : 1;
    const speed = this.def.speed * pursuit * (this.variant === 'night' || this.variant === 'nightElite' ? 1.1 : 1) * jamK * (this.mech?.speedMul ?? 1);

    switch (this.state) {
      case 'spawn': {
        this.pose.action = 'spawn'; this.pose.t = clamp01(this.stT / 0.8);
        if (this.stT >= 0.8) this.setState(this.aggro ? 'chase' : 'idle');
        break;
      }
      case 'idle': {
        this.pose.action = 'idle'; this.pose.charge = 0;
        this.wanderT -= dt;
        if (this.wanderT <= 0) {
          this.wanderT = rand(2.5, 7);
          const r = this.camp?.def.posts ? 1.65 : this.camp?.def.r ?? 5, a = rand(0, TAU), d = rand(0, r);
          this.wanderX = this.home.x + Math.cos(a) * d; this.wanderZ = this.home.z + Math.sin(a) * d;
          if (Math.random() < 0.35) { this.wanderX = this.pos.x; this.wanderZ = this.pos.z; }
        }
        const wx = this.wanderX - this.pos.x, wz = this.wanderZ - this.pos.z, wd = Math.hypot(wx, wz);
        if (wd > 0.6 && !this.isBoss) { wantVx = (wx / wd) * speed * 0.3; wantVz = (wz / wd) * speed * 0.3; face = Math.atan2(wx, wz); this.pose.action = 'move'; }
        // home and unbothered: mend, and forget an alert that can no longer be acted on
        if (!this.aggro && this.hp < this.maxHp) { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * (this.mending ? MEND : 0.35) * dt); if (this.hp >= this.maxHp) { this.phase = 1; this.mending = false; } }
        if (this.aggro && !canSee && outdoors) this.aggro = false;
        // on guard at home: the player is still about but out of reach. Face them, shields up, until they come in
        if (this.aggro && hostile && (!inReach || this.holdT > 1)) {
          this.holdT = Math.max(1, this.holdT - dt); face = toPlayer; wantVx = 0; wantVz = 0; this.pose.action = 'idle';
          break;
        }
        this.holdT = 0;
        // noticing needs a clear line of sight (a robot alerted by a packmate comes looking regardless)
        if (canSee && (onPost && dist < this.def.aggro * (this.level + 4 < g.state.d.level ? 0.6 : 1) && this.sees() || this.aggro)) {
          this.aggro = true; this.farT = 0; this.setState('chase');
          this.gcd = opening && this.camp?.def.posts ? rand(.3,.55) : rand(.3,.9);
          this.mobs.alertNear(this);
          g.sfx('enemy_alert', { pos: this.pos, vol: 0.6 });
        }
        break;
      }
      case 'chase': {
        this.pose.action = 'move'; this.pose.charge = 0;
        const hd = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
        if (!this.aggro) { this.setState('return'); break; }
        const seen = !outdoors || ((this.isBoss || this.sees()) &&
          !this.mobs.covered(pl.pos,this.pos,this.lift+this.fly+this.height*.55));
        // tied to home: past its reach it falls back on guard (a ranged robot first holds the edge and shoots)
        const lim = this.reachLeash, ranged = !!(this.mech?.keep ?? this.role?.keep ?? this.def.keep);
        // and when it cannot close on a player beyond its attacks (a ledge, a wall, a player out past its reach),
        // it breaks off rather than stand there being plinked
        if (dist < this.bestD - 1) { this.bestD = dist; this.stuckT = 0; } else this.stuckT += dt;
        const cannot = this.stuckT > (inReach ? 4 : 2.5) && dist > this.maxRange + this.radius + 2 && !this.isBoss;
        if (hd > lim + (ranged ? 6 : 0) || (!canSee && !ranged) || cannot) { this.bestD = 1e9; this.stuckT = 0; this.holdT = cannot ? 6 : 0; this.setState('return'); break; }
        face = toPlayer;
        const reach = this.radius + 0.5;
        // against a ranged weapon some robots fight differently (data/shooter-roles.ts)
        const role = this.role;
        const keep = this.mech?.keep ?? role?.keep ?? this.def.keep, sk = role?.strafe ?? 0.45;
        // At the first stations the next mite crosses into view before
        // committing. It moves its own feet, never the player's camera.
        const field = opening && this.camp?.def.posts && !keep && !g.cameraRig.fp && !g.cameraRig.cine;
        let lane = g.cameraRig.yaw+Math.PI, reposition = false, runIn = false;
        if (field && g.camera.position.distanceToSquared(pl.pos)<20*20) {
          const q = this.center(_v).project(g.camera), away = toPlayer+Math.PI;
          const follow = g.cameraRig.framesCombat && !g.cameraRig.steering;
          const focus = follow && g.engage.framed;
          if (focus && focus!==this && focus.alive) {
            // Anticipate the edge of a turning shot. The waiting machine
            // approaches from beside the duel instead of passing behind it.
            const next = Math.atan2(focus.pos.x-pl.pos.x,focus.pos.z-pl.pos.z);
            lane += clamp(angleDiff(lane,next),-.76,.76)*.7;
          }
          // A landing takes longer to announce than a bite, so leave
          // enough room for the fighter to finish the preceding cut.
          const jump = dist>=3;
          reposition = Math.abs(q.x) > (jump ? .55 : .74) || q.y < (jump ? -.40 : -.76) || q.y>.78 || q.z<0 || q.z>1 ||
            (jump && Math.abs(angleDiff(lane,away))>1.12);
          // A launch can be clear from the mite to Rook and still be
          // hidden from the lens by a shoring plank or a gate pier.
          const eligible = seen && this.gcd <= 0 && this.mobs.canAttack(this);
          const hidden = jump && (q.z > 1 || q.z < 0 || Math.abs(q.x) > .84 || Math.abs(q.y) > .82);
          const orbit = hidden && focus === this ? 3 : 2;
          let screened = false;
          if (eligible && follow && !hidden && (!reposition || this.approachT + dt >= orbit) && this.approachT < 4) {
            const eye = g.camera.position, ray = this.center(_sight).sub(eye), d = ray.length();
            if (d > .15) {
              ray.divideScalar(d);
              screened = !!g.physics.raycast(eye, ray, d-.15, RAY_WORLD) || g.chunks.camOcc.wall(eye, ray, d-.15) !== null;
            }
          }
          // Give a flanker one orbit, then close the gap instead of
          // committing unseen. Looking away can't stall the pack.
          if (eligible && (reposition || screened)) this.approachT += dt;
          if (this.approachT >= orbit) reposition = false;
          runIn = !reposition && follow && (hidden || screened) && this.approachT < 4;
        }
        if (role?.turn) turn *= role.turn;
        this.strafeT -= dt;
        if (this.strafeT <= 0) { this.strafeT = role?.strafe ? rand(0.9, 2.2) : rand(1.5, 3.5); this.strafe = Math.random() < 0.5 ? -1 : 1; }
        const dx = px / (dist || 1), dz = pz / (dist || 1);
        if (keep) {
          // at the edge of its reach a gunner does not step further out after the player
          const s = dist < keep[0] ? -0.8 : dist > keep[1] && hd < lim ? 1 : 0;
          wantVx = dx * speed * s + -dz * this.strafe * speed * sk; wantVz = dz * speed * s + dx * this.strafe * speed * sk;
        } else {
          // Circle to either side of the current exchange. Waiting machines
          // leave a clear corridor for the next attacker and a line of sight
          // to the hero. Only the rear ranks in a deep pack wrap behind.
          const waiting = reposition || this.gcd > 0.2 || !this.mobs.canAttack(this);
          const stop = reach + (waiting ? 2.4 : 0.7);
          if (waiting && !this.isBoss && (this.mobs.packSize > 1 || reposition)) {
            const target = g.combat.target;
            let ang = pl.yaw + (opening ? this.flank * 0.85 : Math.PI + this.flank * 1.2);
            const mother = this.summoner;
            if (field) {
              ang = lane + this.flank*(g.camera.aspect<1 ? .47 : .77);
            } else if (mother?.alive && mother.mech?.kind === 'brood') {
              // Guard the shell from either side. Do not circle around
              // behind a player who is looking directly at the shield.
              const lane = Math.atan2(mother.pos.x-pl.pos.x,mother.pos.z-pl.pos.z);
              ang = lane + this.flank*1.12;
              if (g.terrain.slope(pl.pos.x+Math.sin(ang)*stop,pl.pos.z+Math.cos(ang)*stop) > .15)
                ang = lane - this.flank*1.12;
            } else if (!opening && this.camp && this.mobs.packSize <= 5) {
              // Keep a chosen opponent on its own side of the player. A
              // second robot can then step forward instead of crossing it.
              if (target === this) ang = toPlayer + Math.PI + this.flank*.26;
              else {
                const lane = target?.alive ? Math.atan2(target.pos.x-pl.pos.x,target.pos.z-pl.pos.z) : pl.yaw;
                ang = lane + this.flank*1.33;
                if (g.terrain.slope(pl.pos.x+Math.sin(ang)*stop,pl.pos.z+Math.cos(ang)*stop) > .15)
                  ang = lane - this.flank*1.33;
              }
            }
            const tx = pl.pos.x + Math.sin(ang) * (stop + 0.6), tz = pl.pos.z + Math.cos(ang) * (stop + 0.6);
            let ox = tx - this.pos.x, oz = tz - this.pos.z;
            const od = Math.hypot(ox, oz);
            // go round, not through: push the path out of the player's circle
            if (dist < stop + 1.2) { ox -= dx * 1.5; oz -= dz * 1.5; }
            const ol = Math.hypot(ox, oz) || 1;
            if (od > 0.8) { wantVx = (ox / ol) * speed * 0.85; wantVz = (oz / ol) * speed * 0.85; }
          } else if (dist > stop) { wantVx = dx * speed; wantVz = dz * speed; }
          else if (waiting) { wantVx = -dz * this.strafe * speed * 0.5; wantVz = dx * this.strafe * speed * 0.5; if (dist < stop - 1) { wantVx -= dx * speed * 0.5; wantVz -= dz * speed * 0.5; } }
        }
        // pick an attack (needs a line of sight; a player who stands still invites the leaps, lobs and charges)
        if (!reposition && !runIn && this.gcd <= 0 && !this.mech?.busy && this.mobs.canAttack(this) && (this.kind === 'titan' || Math.abs(angleDiff(this.yaw, toPlayer)) < 0.9) && seen && (this.isBoss || this.sees())) {
          const eff = dist - this.radius * (this.isBoss ? 0.5 : 0.3);
          const still = this.mobs.playerStill > 1.6;
          let total = 0;
          const ok: AttackDef[] = [];
          for (const a of this.attackList()) {
            if ((this.cds.get(a.id) ?? 0) > 0) continue;
            if (a.id === 'fist' && this.kind === 'titan' && this.mobs.game.hooks.leftJackSet?.()) continue;
            if (eff < a.range[0] || eff > a.range[1]) continue;
            if (a.minPhase && this.phase < a.minPhase) continue;
            if (a.maxPhase && this.phase > a.maxPhase) continue;
            if (a.type === 'summon' && this.mobs.countSummons(this) >= 6) continue;
            if (this.mech && !this.mech.allow(a)) continue;
            const w = (a.weight ?? 1) * (still && (a.type === 'leap' || a.type === 'lob' || a.type === 'charge' || a.type === 'rain' || a.type === 'slam') ? 3 : 1);
            ok.push(a); total += w; this.wts.set(a, w);
          }
          if (ok.length) {
            let r = Math.random() * total, pick = ok[0];
            for (const a of ok) { r -= this.wts.get(a) ?? 1; if (r <= 0) { pick = a; break; } }
            this.beginAttack(pick);
          }
        }
        break;
      }
      case 'windup': {
        const a = this.atk!;
        if (this.tele && this.stT >= .09) this.tele.mesh.visible = true;
        const t = clamp01(this.stT / this.windupOf(a));
        this.windupCue(a, t, dt);
        this.pose.action = 'windup'; this.pose.t = t; this.pose.charge = t; this.pose.cue = a.type;
        const lockAt = a.type === 'charge' || a.type === 'beam' ? 0.7 : a.type === 'leap' || a.type === 'lob' ? 0.6 : 0.85;
        if (!this.locked) {
          face = toPlayer; turn = this.def.turn * 1.4;
          // A first-day guard commits to the sector the player rolled
          // out of. Turning after the departing roll would erase both
          // the advertised bite and the opportunity to answer it.
          const from = a.type === 'melee' && this.teachingGuard && this.stT >= .09 &&
            this.windupOf(a) - this.stT <= ROLL_PROTECTION && g.combat.protectedRollFrom;
          const lock = t >= lockAt || !!(from && this.meleeHits(a, from, this.meleeRadius(a)));
          this.updateTelegraphAim(a, dist, lock);
          if (lock) {
            this.locked = true; this.lockYaw = this.yaw;
            // a gunner's shot goes down the lane it marked, not after the player: stepping out of the red dodges it
            if (a.type === 'shot' && this.tele) this.aimPt.set(pl.pos.x, pl.pos.y + 1.0, pl.pos.z);
          }
        }
        if (t >= 1) { this.setState('active'); this.fired = 0; this.tick = 0; this.startPos.copy(this.pos); this.onActiveStart(a); }
        break;
      }
      case 'active': {
        const a = this.atk!;
        const t = clamp01(this.stT / a.active);
        this.pose.action = a.anim ?? 'attack'; this.pose.t = t; this.pose.charge = 1 - t;
        this.updateActive(a, dt, t, dist, toPlayer);
        if (a.type === 'cone') { face = toPlayer; turn = 1.1; }
        if (this.stT >= a.active && this.state === 'active') {
          this.endTele(); this.lift = 0;
          this.setState('recover');
          // A moving charge resists interrupts. Resolve a wall impact after it
          // has stopped so crash mechanics can open their full punish window.
          if (a.type === 'charge' && this.fired === 2) this.mech?.onCrash(a);
        }
        break;
      }
      case 'recover': {
        const a = this.atk!;
        const rec = a.recover * this.status.attackMul;
        this.pose.action = 'recover'; this.pose.t = clamp01(this.stT / rec); this.pose.charge = 0;
        // Even the short lane stays still until the earned counter closes.
        if (this.stT >= rec && g.combat.skiddingRam !== this) { this.mobs.release(this); this.atk = null; this.locked = false; this.setState('chase'); this.gcd = rand(0.25, 0.7) * (this.isBoss ? 0.7 : 1) * this.status.attackMul; }
        break;
      }
      case 'broken': {
        // slumped, core open: cannot act. The meter runs down over the break to show when it will stand.
        this.pose.action = 'broken'; this.pose.t = (this.pose.time * 0.45) % 1; this.pose.charge = 0;
        this.stag = this.staggerCap * Math.max(0, 1 - this.stT / this.brokenDur);
        if (this.rig.root.visible && Math.random() < dt * 12) {
          // Emery and smoke originate at the vent even when viewed from behind.
          const core = this.rig.sockets.core.getWorldPosition(_v);
          const s = (0.7 + this.radius * 0.6) * (0.85 + 0.3 * Math.sin(this.pose.time * 14));
          g.fx.play('robot.broken', core, undefined, 0xffd890, s, this.radius);
        }
        if (this.stT >= this.brokenDur) {
          this.stag = 0; this.breakImmune = this.brk.immune;
          this.setState('chase'); this.gcd = Math.max(this.gcd, 0.5);
          if (this.isBoss || this.cls === 'elite') { g.sfx(this.isBoss ? 'boss_roar' : 'enemy_alert', { pos: this.pos, vol: 0.8 }); g.fx.ring(_v.set(this.pos.x, this.pos.y + 0.1, this.pos.z), this.radius * 3 + 2, 0xffffff, 0.35, 2); }
        }
        break;
      }
      case 'stagger': {
        this.pose.action = 'stagger'; this.pose.t = clamp01(this.stT / 0.5); this.pose.charge = 0;
        if (this.atk) { this.mobs.release(this); this.atk = null; this.lift = 0; }
        if (this.stT >= 0.5) { this.setState('chase'); this.gcd = Math.max(this.gcd, 0.4); }
        break;
      }
      case 'stun': {
        if (this.fakeDead) { this.pose.action = 'death'; this.pose.t = 0.75; } else { this.pose.action = 'stun'; this.pose.t = (this.pose.time * 0.8) % 1; }
        this.pose.charge = 0;
        if (this.atk) { this.mobs.release(this); this.atk = null; this.lift = 0; }
        if (!this.fakeDead && Math.random() < dt * 8) g.fx.emit(this.center(_v), { count: 1, speed: [1, 3], life: [0.2, 0.4], size: [0.05, 0.1], color: 0x7ff0ff, glow: 4, sprite: SP.STREAK, stretch: 0.08, radius: this.radius });
        if (this.stT >= 0.6) { this.setState('chase'); this.gcd = Math.max(this.gcd, 0.3); }
        break;
      }
      case 'return': {
        this.pose.action = 'move'; this.pose.charge = 0;
        const hx = this.home.x - this.pos.x, hz = this.home.z - this.pos.z, hd = Math.hypot(hx, hz);
        // a real reset mends over several seconds; falling back on guard mends nothing
        if (this.mending) { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * MEND * dt); if (this.hp >= this.maxHp) this.mending = false; }
        if (hd < (this.aggro ? 4 : 1.5)) { this.setState('idle'); this.phase = this.hp >= this.maxHp ? 1 : this.phase; }
        else {
          face = Math.atan2(hx,hz);
          if(outdoors && this.fly<.3) face=this.returnBearing(face,hd,dt);
          wantVx = Math.sin(face)*speed*1.5; wantVz = Math.cos(face)*speed*1.5;
        }
        // back into the fight when the player comes into reach (or, reset, comes back in close)
        if (this.aggro ? canSee && inReach && hd < this.reachLeash * 0.8 : onPost && canSee && dist < this.def.aggro * 0.6 && hd < this.leash * 0.5 && !(g.combat.graceT > 0)) { this.aggro = true; this.mending = false; this.setState('chase'); }
        break;
      }
      case 'dead': {
        this.pose.action = 'death'; this.pose.t = clamp01(this.stT / 0.55);
        if (this.stT >= 0.55) { this.mobs.finishDeath(this); return; }
        break;
      }
    }

    // a flyer climbs while it fights and comes down to dive, when stunned, broken or dead
    const fr = this.role?.fly ?? 0, st = this.state, diving = this.atk?.type === 'leap' && (st === 'windup' || st === 'active');
    const flyT = fr && this.aggro && (st === 'chase' || st === 'windup' || st === 'active' || st === 'recover' || st === 'stagger') && !diving ? fr : 0;
    if (this.fly || flyT) this.fly = damp(this.fly, flyT, diving || !flyT ? 6 : 1.6, dt);
    if (this.fly < 1e-3 && !flyT) this.fly = 0;

    // steering: simple wall avoidance + separation
    const moving = this.state === 'idle' || this.state === 'chase' || this.state === 'return';
    const cover = outdoors ? g.cratefall?.cover : undefined;
    const walls = outdoors ? this.mobs.cribs : undefined;
    if (moving) {
      const wl = Math.hypot(wantVx, wantVz);
      const returning=this.state==='return' && outdoors && this.fly<.3;
      if(!returning) this.homeTurnT=this.homeTurn=0;
      const goal = returning ? this.home : pl.pos;
      if ((this.state === 'chase' || returning) && this.fly < 1.5 &&
          (skirtDrop(cover,this.pos,goal,this.radius,_steer) || skirtDrop(walls,this.pos,goal,this.radius,_steer)) &&
          (wl > .2 || !this.sees())) {
        wantVx = _steer.x * speed; wantVz = _steer.z * speed;
        this.avoid = 0; this.avoidT = 0;
      } else if (wl > 0.2 && !returning) {
        this.avoidT -= dt;
        if (this.avoidT <= 0) {
          this.avoidT = 0.22;
          this.avoid = 0;
          _v.set(this.pos.x, this.pos.y + Math.min(0.6, this.height * 0.5) + this.hover, this.pos.z);
          _d.set(wantVx / wl, 0, wantVz / wl);
          const hit = g.physics.raycast(_v, _d, this.radius + 1.6);
          if (hit) this.avoid = (hit.normal.x * _d.z - hit.normal.z * _d.x) > 0 ? 1 : -1;
          else if (this.floor === null) {
            // steep terrain ahead
            const nh = g.terrain.h(this.pos.x + _d.x * 1.6, this.pos.z + _d.z * 1.6);
            if (nh - this.pos.y > 1.5) this.avoid = this.strafe;
          }
        }
        if (this.avoid) { const ox = wantVx; wantVx = -wantVz * this.avoid; wantVz = ox * this.avoid; }
      }
      const acc = 10;
      this.vx = damp(this.vx, wantVx, acc, dt); this.vz = damp(this.vz, wantVz, acc, dt);
    } else if (this.state !== 'active') { this.vx = damp(this.vx, 0, 12, dt); this.vz = damp(this.vz, 0, 12, dt); }
    this.knockX = damp(this.knockX, 0, 6, dt); this.knockZ = damp(this.knockZ, 0, 6, dt);
    if (this.state !== 'active' || (this.atk && this.atk.type !== 'charge' && this.atk.type !== 'leap')) {
      this.stepGround((this.vx + this.knockX) * dt, (this.vz + this.knockZ) * dt);
    }
    clearDrops(cover,this.pos,this.radius,this.lift+this.fly);
    clearDrops(walls,this.pos,this.radius,this.lift+this.fly);
    // stay in the east half outdoors; stay inside interiors' bounds via leash
    if (this.floor === null) { this.pos.x = clamp(this.pos.x, 12.5, 247); this.pos.z = clamp(this.pos.z, -247, 247); }
    else if (this.mobs.bounds) this.mobs.bounds(this.pos, this.radius);
    if (this.kind === 'titan') {
      this.pos.copy(this.home);
      this.vx = this.vz = this.knockX = this.knockZ = 0;
      this.yaw = 0; face = null;
      this.lockYaw = 0;
      if (this.pose.action === 'move') this.pose.action = 'idle';
    }
    this.pos.y = this.ground();
    if (face !== null && !this.locked) this.yaw = dampAngle(this.yaw, face, turn, dt);
    else if (this.locked && this.state === 'windup') this.yaw = this.lockYaw;
    this.pose.phase = this.phase;
    this.pose.speed = Math.hypot(this.vx, this.vz);
    this.pose.aimYaw = clamp(angleDiff(this.yaw, toPlayer), -1.2, 1.2) * (this.aggro ? 1 : 0);
    this.pose.aimPitch = this.aggro ? clamp(Math.atan2(pl.pos.y + 1 - (this.pos.y + this.height * 0.7), Math.max(1, dist)), -0.8, 0.8) : 0;
    this.bodyLanguage(dt);
    const S = this.status.t;
    this.pose.status = S.burn > 0 ? 'burn' : S.shock > 0 ? 'shock' : S.jam > 0 ? 'jam' : null;
    // a jammed robot moves like it is wading through glue: the whole rig runs slow and stutters
    const jam = this.status.t.jam > 0;
    this.poseHold -= dt;
    if (this.poseHold <= 0 || st === 'windup' || st === 'active') {
      this.rig.update(jam ? dt * (Math.sin(this.pose.time * 11) > 0.55 ? 0.05 : 0.45) : dt, this.pose);
    }
    if (this.pose.sweepYaw !== undefined && this.sweepEnd) {
      const lens = this.rig.sockets.weak.getWorldPosition(_v);
      wardenSweep(g.fx, lens, this.sweepEnd, this.atk?.color ?? 0x9abcb6);
    }
  }
  private wts = new Map<AttackDef, number>();
  private leanX = 0; private squash = 0; private cueT = 0;
  private announced = 0;
  /** The pose, mark, offscreen warning and sound share the announced
   * duration. A jam wearing off cannot bring a committed hit forward. */
  windupOf(a: AttackDef) {
    if (this.state==='windup' && a===this.atk && this.announced>0) return this.announced;
    return a.windup * this.status.attackMul * (this.variant==='night' || this.variant==='nightElite' ? .9 : 1);
  }
  /** Side exits must follow the same bearing as the locked hit volume. */
  get forkYaw() { return this.lockYaw; }

  /** Seconds until the front of the forks crosses the hero. The first
   * part of the tell still steers. A lane already passed is harmless. */
  get forkArrival(): number | null {
    const a = this.atk;
    if (a?.type !== 'charge' || this.mech?.kind !== 'ram') return null;
    const aiming = this.state === 'windup';
    if (!aiming && (this.state !== 'active' || this.fired)) return null;
    if (aiming && !this.locked) return Infinity;
    const p = this.mobs.game.player.pos, x = p.x - this.pos.x, z = p.z - this.pos.z;
    const sx = Math.sin(this.lockYaw), sz = Math.cos(this.lockYaw);
    const forward = x*sx + z*sz, side = Math.abs(x*sz - z*sx);
    const remaining = aiming ? a.length! : a.length! - Math.hypot(this.pos.x-this.startPos.x, this.pos.z-this.startPos.z);
    if (side >= a.width!*.5 + .3 || forward <= -this.radius || forward > remaining + this.radius + 1.2) return null;
    return (aiming ? Math.max(0, this.windupOf(a)-this.stT) : 0) + Math.max(0, forward - this.radius - 1.2)*a.active/a.length!;
  }
  /**
   * Whole-body pose the AI can give without touching the model: lean into a charge, rear back before a
   * slam, crouch before a leap, slump when broken. Plus the hit-flash and status tint on every material.
   */
  private bodyLanguage(dt: number) {
    const a = this.atk, st = this.state, root = this.rig.root;
    let lean = 0, sq = 0;
    if (st === 'windup' && a) {
      const t = this.pose.t, e = t * t * (3 - 2 * t);
      switch (a.type) {
        case 'melee': lean = -0.16 * e; break;                 // draw back
        case 'slam': lean = -0.3 * e; sq = -0.08 * e; break;   // rear up
        case 'leap': lean = 0.12 * e; sq = 0.2 * e; break;     // crouch
        case 'charge': lean = 0.24 * e; sq = 0.08 * e; break;  // head down, dig in
        case 'ring': sq = 0.16 * e; break;                     // gather
        case 'summon': lean = -0.22 * e; break;
        default: lean = -0.08 * e; break;                      // brace for the shot
      }
    } else if (st === 'active' && a && (a.type === 'melee' || a.type === 'slam')) lean = 0.18 * (1 - this.pose.t);
    else if (st === 'active' && a && a.type === 'charge') lean = 0.2;
    else if (st === 'broken') { const t = clamp01(this.stT / 0.35); lean = 0.32 * t + Math.sin(this.pose.time * 2.2) * 0.03; sq = 0.14 * t; }
    if (this.isBoss) { lean *= 0.4; sq *= 0.4; }
    this.leanX = damp(this.leanX, lean, st === 'active' ? 30 : 14, dt); this.squash = damp(this.squash, sq, 14, dt);
    root.position.set(this.pos.x, this.pos.y + this.lift + this.fly, this.pos.z);
    root.rotation.y = this.yaw; root.rotation.x = this.leanX;
    root.rotation.z = 0;
    if ((this.recoilT < 0.36 || !this.alive) && this.kind !== 'titan') {
      this.recoilT += dt;
      const u = Math.min(1, this.recoilT / 0.36);
      const kick = Math.sin(u * Math.PI * 2) * (1 - u) ** 2 * 1.7;
      const fall = this.alive ? 0 : clamp01(this.stT * 2);
      root.position.x += this.recoilX * (kick + fall);
      root.position.z += this.recoilZ * (kick + fall);
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      root.rotation.x += (this.recoilX * sy + this.recoilZ * cy) * kick;
      root.rotation.z -= (this.recoilX * cy - this.recoilZ * sy) * kick;
    }
    const k = 1 - this.squash;
    root.scale.set(this.baseScale.x * (1 + this.squash * 0.4), this.baseScale.y * k, this.baseScale.z * (1 + this.squash * 0.4));
    // tint: hit flash wins, then broken, burn, shock, jam
    const S = this.status, t = this.pose.time;
    let col = 0xffffff, w = this.flash;
    if (st === 'broken') { const b = 0.36 + 0.16 * Math.sin(t * 9); if (b > w) { col = 0xffb050; w = b; } }
    else if (S.t.burn > 0) { const b = 0.2 + 0.12 * Math.sin(t * 17) * Math.sin(t * 5.3); if (b > w) { col = 0xff5a10; w = b; } }
    else if (S.t.shock > 0) { const b = Math.random() < 0.25 ? 0.55 : 0.12; if (b > w) { col = 0x9ff6ff; w = b; } }
    else if (S.t.jam > 0) { const b = Math.sin(t * 11) > 0.55 ? 0.45 : 0.26; if (b > w) { col = 0xffc21a; w = b; } }
    // (the robot that is winding up carries the warning's own red on its rim, growing as the blow comes: the
    // ring on the floor says where, and this says who. Without it the ring was easier to find than its source)
    else if (st === 'windup' && this.tele) { const b = 0.3 + 0.4 * Math.min(1, this.pose.charge); if (b > w) { col = TELE_RED; w = b; } }
    else if (this.heatGlow > 0.02) { const b = this.heatGlow * (0.8 + 0.2 * Math.sin(t * 13)); if (b > w) { col = 0xff8a2a; w = b; } }
    if (col !== this.tintCol) { this.tintCol = col; _c.setHex(col); for (const m of this.rig.materials) m.flash.value.set(_c.r, _c.g, _c.b, w); }
    else for (const m of this.rig.materials) m.flash.value.w = w;
  }
  private tintCol = 0xffffff;
  private baseScale = new THREE.Vector3(1, 1, 1);
  /**
   * A cue for each attack at the start of its wind-up, before the floor shape means anything: a glint at
   * the weapon in the attack's colour, a light on the ground, the robot's own wind-up sound.
   */
  private windupCue(a: AttackDef, t: number, dt: number) {
    if (!this.rig.root.visible) return;
    const g = this.mobs.game, fx = g.fx;
    this.cueT -= dt;
    if (this.cueT > 0) return;
    this.cueT = a.type === 'melee' || a.type === 'leap' ? 0.18 : 0.10;
    const emitter = a.type === 'spin' ? this.rig.sockets.weak : this.rig.sockets.muzzle;
    const src = (emitter ?? this.rig.sockets.core).getWorldPosition(_v);
    const col = a.color ?? this.def.glow;
    const s = (0.25 + 0.55 * t) * (this.isBoss ? 2.5 : 0.7 + this.radius * 0.4);
    if (a.type !== 'leap' && a.type !== 'melee') {
      fx.emit(src, { count: 1, speed: [0, 0], life: [0.06, 0.10], size: [s * 0.32, s * 0.50], color: col, glow: 1.5, sprite: SP.GLOW });
    }
    if (a.type === 'charge' && Math.random() < 0.5) fx.dust(_v2.set(this.pos.x - Math.sin(this.yaw) * this.radius, this.pos.y + 0.1, this.pos.z - Math.cos(this.yaw) * this.radius), 1, 0.7);
    if ((a.type === 'beam' || a.type === 'shot' || a.type === 'lob' || a.type === 'rain' || a.type === 'cone') && Math.random() < 0.6) {
      // energy drawn in toward the muzzle
      _d.set(rand(-1, 1), rand(-0.4, 1), rand(-1, 1)).normalize();
      _v2.copy(src).addScaledVector(_d, 0.8 + this.radius * 0.5);
      fx.emit(_v2, { count: 1, dir: _d.negate(), spread: 0.05, speed: [2.5, 3.5], life: [0.17, 0.21], size: [0.035, 0.065], color: col, glow: 1.4, sprite: SP.STREAK, stretch: 0.06 });
    }
  }

  /** The robot's attacks, plus its shooter-stance role's extra one. */
  private attackList(): AttackDef[] {
    const x = this.role?.extra;
    if (!x) return this.attacks;
    if (!this.roleAtk || this.roleAtk[this.roleAtk.length - 1] !== x) this.roleAtk = [...this.attacks, x];
    return this.roleAtk;
  }
  private beginAttack(a: AttackDef) {
    const g = this.mobs.game;
    this.atk = a; this.locked = false; this.laneL = 0;
    if (this.mech?.kind === 'brood' && a.id === 'unpack') this.pose.broodPacked = a.count;
    this.cds.set(a.id, a.cd * rand(0.9, 1.2));
    this.mobs.claim(this);
    this.setState('windup');
    this.pose.action='windup'; this.pose.t=this.pose.charge=0; this.pose.cue=a.type;
    this.announced=0;
    // red on the floor always means "leave"; the attack's own colour is for the cue and the hit
    const y = this.pos.y, col = TELE_RED, dur = this.announced=this.windupOf(a);
    this.mobs.warn(this);
    const fx = g.fx;
    switch (a.type) {
      case 'melee': this.tele = fx.telegraph({ shape: 1, x: this.pos.x, y, z: this.pos.z, radius: this.meleeRadius(a), angle: a.angle, yaw: this.yaw, dur, color: col }); break;
      case 'slam': this.tele = fx.telegraph({ shape: 0, x: this.pos.x, y, z: this.pos.z, radius: a.radius!, dur, color: col }); break;
      case 'cone': this.tele = fx.telegraph({ shape: 1, x: this.pos.x, y, z: this.pos.z, radius: a.radius!, angle: a.angle, yaw: this.yaw, dur: dur + a.active, color: col, hold: true }); break;
      case 'charge': case 'beam': this.tele = fx.telegraph({ shape: 2, x: this.pos.x, y, z: this.pos.z, w: a.width, l: a.length, yaw: this.yaw, dur, color: col }); break;
      case 'leap': this.tele = fx.telegraph({ shape: 0, x: g.player.pos.x, y: g.player.pos.y, z: g.player.pos.z, radius: a.radius!, dur: dur + a.active, color: col, hold: true }); break;
      case 'ring': this.tele = fx.telegraph({ shape: 0, x: this.pos.x, y, z: this.pos.z, radius: Math.min(5, a.radius!), dur, color: col }); break;
      case 'channel': case 'spin': this.tele = fx.telegraph({ shape: 2, x: this.pos.x, y, z: this.pos.z, w: a.width! * 1.6, l: a.length, yaw: this.yaw, dur: dur + a.active, color: col, hold: true }); break;
      case 'shot':
        // the shooter stance: a gunner marks its lane on the ground before it fires (data/shooter-roles.ts)
        if (this.role) {
          this.laneL = Math.min(a.range[1] + 2, Math.hypot(g.player.pos.x - this.pos.x, g.player.pos.z - this.pos.z) + 3);
          this.tele = fx.telegraph({ shape: 2, x: this.pos.x, y, z: this.pos.z, w: 1.1 + (a.spread ?? 0) * 12, l: this.laneL, yaw: this.yaw, dur, color: col });
        }
        break;
      default: break;
    }
    // Lead with the body's weight shift. Keep the original impact time so
    // the ring's last pulse still meets the blow.
    if (this.tele) this.tele.mesh.visible = false;
    g.sfx(this.isBoss ? 'boss_windup' : 'enemy_windup', { pos: this.pos, vol: 0.7 });
  }

  /** Before the aim locks, telegraphs track the player. */
  private updateTelegraphAim(a: AttackDef, dist: number, locking: boolean) {
    const g = this.mobs.game, t = this.tele;
    if (!t && a.type !== 'leap') return;
    const m = t?.mesh;
    if (m && (a.type === 'melee' || a.type === 'cone')) { m.rotation.y = this.yaw; m.position.x = this.pos.x; m.position.z = this.pos.z; }
    else if (m && (a.type === 'charge' || a.type === 'beam' || a.type === 'channel' || a.type === 'spin' || a.type === 'shot')) {
      const l = (a.type === 'shot' ? this.laneL : a.length!) / 2;
      m.rotation.y = this.yaw;
      m.position.set(this.pos.x + Math.sin(this.yaw) * l, this.pos.y + 0.07, this.pos.z + Math.cos(this.yaw) * l);
    } else if (a.type === 'leap') {
      this.aimPt.copy(g.player.pos);
      if (this.kind === 'mite' && this.floor === null) {
        // Show where a runner is going. This entire block stops updating at
        // the existing aim lock. The landing and the ring share the same point.
        _d.set(g.player.vel.x, 0, g.player.vel.z);
        const speed = _d.length();
        if (speed > 1) {
          _d.multiplyScalar(1 / speed);
          // A lock occurs at 60% of the windup. Predict a jog through the
          // remaining windup and flight, capped below a full sprint's travel.
          const remaining = this.windupOf(a) * 0.4 + a.active;
          // A cut can move the feet faster than a sprint for a tenth of
          // a second. Its approach ends at contact. Extrapolating that
          // speed through the flight put the warning behind the attacker.
          const planted = g.player.lungeT > 0 || (g.player.action && g.player.moveHeading === null);
          const travel = planted ? clamp(g.player.lungeT,0,remaining) : remaining;
          const lead = Math.min(4.25, speed * travel);
          _v.copy(this.aimPt).y += 0.55;
          const wall = g.physics.raycast(_v, _d, lead, RAY_WORLD);
          _v2.copy(this.aimPt).addScaledVector(_d, wall ? Math.max(0, wall.dist - 0.35) : lead);
          if (!inTown(_v2.x, _v2.z) && Math.abs(g.terrain.h(_v2.x, _v2.z) - g.terrain.h(this.aimPt.x, this.aimPt.z)) < 1.5)
            this.aimPt.copy(_v2);
        }
      }
      if (locking && this.kind === 'mite' && this.floor === null) {
        // Choose a clear landing when the warning locks. A runner can draw the mite
        // toward a wall, so sweeping only the runner's predicted motion is insufficient.
        const radius = Math.min(.48, this.radius * .78);
        const centre = Math.max(.65, radius + .22);
        _v.copy(this.pos).y += centre;
        _d.set(this.aimPt.x, g.terrain.h(this.aimPt.x, this.aimPt.z) + centre, this.aimPt.z).sub(_v);
        const length = _d.length();
        if (length > .01) {
          _d.multiplyScalar(1 / length);
          const hit = g.physics.spherecast(_v, _d, length, radius, RAY_WORLD);
          if (hit !== null) {
            this.aimPt.copy(_v).addScaledVector(_d, Math.max(0, hit - .14));
            this.aimPt.y = g.terrain.h(this.aimPt.x, this.aimPt.z);
          }
        }
      }
      if (this.floor === null) {
        // A locked landing and its red circle must agree. Stop on the
        // near edge of a bank instead of leaping onto its vertical face.
        if (this.kind === 'mite' && g.terrain.slope(this.aimPt.x,this.aimPt.z) > 1-WALK_NORMAL) {
          _d.subVectors(this.pos,this.aimPt).setY(0);
          const n = _d.length();
          if (n>.01) {
            _d.multiplyScalar(1/n);
            for (let d=0; d<n && g.terrain.slope(this.aimPt.x,this.aimPt.z)>1-WALK_NORMAL; d+=.4)
              this.aimPt.addScaledVector(_d,Math.min(.4,n-d));
          }
          this.aimPt.y = g.terrain.h(this.aimPt.x,this.aimPt.z);
        }
        clearDrops(g.cratefall?.cover,this.aimPt,this.radius);
        clearDrops(this.mobs.cribs,this.aimPt,this.radius);
      }
      m?.position.set(this.aimPt.x, g.groundY(this.aimPt.x, this.aimPt.z, this.aimPt.y + 1) + 0.07, this.aimPt.z);
    } else if (m && (a.type === 'slam' || a.type === 'ring')) { m.position.x = this.pos.x; m.position.z = this.pos.z; }
    void dist;
  }

  private hurt(a: AttackDef, mult = 1, from?: THREE.Vector3) {
    const g = this.mobs.game;
    if (this.mech?.strike(a)) return false;
    const hit = g.combat.hurtPlayer(this.dmg * a.dmg * mult, from ?? this.pos, a.knock ?? 2, this);
    if (hit) this.mech?.landed();
    return hit;
  }
  /** Apply a run's modifiers: health and damage now, the rest as a standing layer (see `run`). */
  applyRun(o: Partial<RunMods> & { hp?: number; dmg?: number }) {
    if (o.hp && o.hp !== 1) { this.maxHp = Math.round(this.maxHp * o.hp); this.hp = Math.round(this.hp * o.hp); }
    if (o.dmg) this.dmg *= o.dmg;
    const r = this.run;
    if (o.taken) r.taken *= o.taken;
    if (o.poise) r.poise *= o.poise;
    if (o.trick) r.trick *= o.trick;
    if (o.rule) r.rule = o.rule;
  }
  /** Start an attack now, whatever the AI would have picked (a mechanic's own move). */
  forceAttack(a: AttackDef) {
    if (!this.alive || this.state === 'broken' || this.state === 'dead' || this.state === 'spawn' || this.state === 'stun' || this.state === 'return') return false;
    this.endTele(); this.locked = false; this.lift = 0;
    if (this.atk) this.mobs.release(this);
    this.beginAttack(a);
    return true;
  }

  private get teachingGuard() {
    return this.kind === 'mite' && this.camp?.def.band === 1 && !this.elite && !this.summoner;
  }

  private meleeRadius(a: AttackDef) { return a.radius! * (this.scale > 1.3 && !this.isBoss ? 1.25 : 1); }

  private meleeHits(a: AttackDef, p: THREE.Vector3, r: number) {
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z;
    return Math.hypot(dx,dz) < r + 0.4 && Math.abs(angleDiff(this.yaw, Math.atan2(dx, dz))) < (a.angle ?? 1) + 0.15 &&
      Math.abs(p.y - this.pos.y) < Math.max(2.5, this.height * 0.5) &&
      (this.floor !== null || !this.mobs.covered(p,this.pos,this.height*.55));
  }

  private landingHits(a: AttackDef, p: THREE.Vector3, center: THREE.Vector3) {
    return Math.hypot(p.x-center.x,p.z-center.z) < a.radius!+.3 && Math.abs(p.y-center.y)<2.2;
  }

  /** The opening guards teach the two different beats. A bite lands at
   * the end of the wind-up. A pounce lands at the end of the flight. */
  get guardStrike() {
    const a = this.atk;
    if (!a || !this.alive || !this.aggro || !this.teachingGuard ||
        !this.targetable || !this.rig.root.visible) return false;
    const p = this.mobs.game.player.pos;
    if (a.type === 'melee' && this.state === 'windup') {
      const left = this.windupOf(a) - this.stT;
      return this.stT >= .09 && left > 0 && left <= ROLL_PROTECTION && this.meleeHits(a, p, this.meleeRadius(a));
    }
    return a.type === 'leap' && this.state === 'active' && !this.fired &&
      a.active - this.stT <= ROLL_PROTECTION && a.active > this.stT && this.landingHits(a, p, this.aimPt);
  }

  private onActiveStart(a: AttackDef) {
    const g = this.mobs.game, pl = g.player, fx = g.fx;
    this.mech?.onActive(a);
    const y = this.pos.y;
    switch (a.type) {
      case 'melee': {
        this.endTele();
        const r = this.meleeRadius(a);
        const catches = (p: THREE.Vector3) => this.meleeHits(a,p,r);
        g.sfx(this.isBoss ? 'boss_swing' : 'enemy_swing', { pos: this.pos });
        if (this.isBoss) { g.cameraRig.shake(0.25); this.center(_v).y = y + 0.3; fx.dust(_v.set(this.pos.x + Math.sin(this.yaw) * r * 0.6, y + 0.2, this.pos.z + Math.cos(this.yaw) * r * 0.6), 10, 2.5); }
        const from = this.teachingGuard ? g.combat.protectedRollFrom : g.combat.dodgeFrom;
        if (catches(pl.pos)) this.hurt(a);
        else if (from && catches(from)) g.combat.evaded(this);
        break;
      }
      case 'slam': {
        this.endTele();
        const d = Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
        _v.set(this.pos.x, y + 0.1, this.pos.z);
        if (a.id === 'blowoff') {
          for (let i = 0; i < 8; i++) {
            const angle = (i + .5) * TAU / 8;
            _v2.set(this.pos.x + Math.sin(angle) * 4, y + .2, this.pos.z + Math.cos(angle) * 4);
            fx.emit(_v2, { count: 3, speed: [1, 2], up: 9, life: [.53, .87], size: [1.1, 1.9], color: 0xe0e6db, color2: 0x8497a6, alpha: .62, grow: 1.86, sprite: SP.SMOKE, additive: false, drag: 1.5 });
            fx.emit(_v2, { count: 2, speed: [1, 2], up: 12, life: [.23, .41], size: [.48, .83], color: 0xcde0e4, alpha: .76, grow: 1.34, sprite: SP.STREAK, stretch: .56, aspect: 5 });
          }
          fx.emit(_v, { count: 22, ringR: 4, speed: [12,16], up: 1.2, life: [.32,.55], size: [1.2,2.4], color: 0xd5e1dd, alpha: .47, grow: 1.62, sprite: SP.PUFF, additive: false, drag: .8 });
          fx.ring(_v, a.radius!, a.color, .5, 1.65);
        } else if (a.id === 'fist') {
          // Damage originates under both feet, while the ram's shoe makes a
          // separate impact at the hand socket in Arena.updatePlant.
          fx.emit(_v, {count: 19, ringR: 3.3, speed: [4,8], up: .9, life: [.35,.68],
            size: [.9,1.8], grow: 1.9, color: 0xb4ae9f, sprite: SP.PUFF, additive: false, alpha: .48, drag: 1.9});
          fx.ring(_v, a.radius!, a.color ?? 0xffa53a, .42, 1.7);
        } else {
          fx.play('enemy.stamp',_v,undefined,a.color ?? 0xffa53a,clamp(this.radius, .85, 2),a.radius!);
        }
        g.cameraRig.shake(clamp(0.5 - Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) * 0.012, 0.1, 0.5) * (this.isBoss ? 1.5 : 1));
        g.sfx(this.isBoss ? 'boss_slam' : 'enemy_slam', { pos: this.pos });
        if (d < a.radius! + 0.3 && Math.abs(pl.pos.y - y) < 2.2) this.hurt(a);
        break;
      }
      case 'leap': { g.sfx('enemy_leap', { pos: this.pos }); break; }
      case 'channel': case 'spin': { this.fired = 0; this.tick = 0; this.spinYaw = this.yaw; g.sfx(this.isBoss ? 'boss_beam' : 'arc_zap', { pos: this.pos }); break; }
      case 'charge': { g.sfx('enemy_charge', { pos: this.pos }); break; }
      case 'beam': {
        this.endTele();
        const sy = Math.sin(this.lockYaw), cy = Math.cos(this.lockYaw);
        const src = this.rig.sockets.muzzle ?? this.rig.sockets.core;
        src.getWorldPosition(_v);
        _v2.set(this.pos.x + sy * a.length!, y + 1.0, this.pos.z + cy * a.length!);
        const col = a.color ?? 0x7ff0ff;
        fx.beam(_v, _v2, col, a.width! * 0.9, 0.35, a.width! * 0.12, 5);
        fx.beam(_v, _v2, 0xffffff, a.width! * 0.3, 0.25, a.width! * 0.2, 6);
        fx.flash(_v, col, 60, 20, 0.3);
        g.cameraRig.shake(this.isBoss ? 0.55 : 0.2);
        g.sfx(this.isBoss ? 'boss_beam' : 'arc_zap', { pos: this.pos });
        for (let i = 0; i < 10; i++) { const k = (i + 0.5) / 10; fx.emit({ x: lerp(_v.x, _v2.x, k), y: y + 0.3, z: lerp(_v.z, _v2.z, k) }, { count: 3, speed: [1, 5], up: 3, life: [0.2, 0.5], size: [0.06, 0.12], color: col, glow: 4, sprite: SP.STREAK, stretch: 0.08, radius: a.width! * 0.4 }); }
        // rect test in the mob's frame
        const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z;
        const along = dx * sy + dz * cy, side = Math.abs(dx * cy - dz * sy);
        if (along > 0 && along < a.length! && side < a.width! / 2 + 0.35 && Math.abs(pl.pos.y - y) < Math.max(3, this.height * 0.4)) this.hurt(a);
        break;
      }
      case 'lob': {
        const n = a.count ?? 1, flight = 1.0 / (a.speed ?? 1);
        for (let i = 0; i < n; i++) {
          const ox = i === 0 ? 0 : rand(-1, 1) * (a.spread ?? 3), oz = i === 0 ? 0 : rand(-1, 1) * (a.spread ?? 3);
          const tx = pl.pos.x + ox + pl.vel.x * 0.35, tz = pl.pos.z + oz + pl.vel.z * 0.35;
          const ty = g.groundY(tx, tz, pl.pos.y + 1);
          const delay = i * 0.18;
          this.mobs.after(delay, this, () => {
            const src = (this.rig.sockets.muzzle ?? this.rig.sockets.core).getWorldPosition(new THREE.Vector3());
            g.combat.lob(src, new THREE.Vector3(tx, ty, tz), flight, a.radius!, this.dmg * a.dmg, a.color ?? 0xff7a2a, this);
            g.sfx('enemy_lob', { pos: this.pos });
          });
        }
        break;
      }
      case 'rain': {
        const n = a.count ?? 4;
        for (let i = 0; i < n; i++) {
          this.mobs.after(i * (a.interval ?? 0.4), this, () => {
            const ox = i % 2 === 0 ? 0 : rand(-7, 7), oz = i % 2 === 0 ? 0 : rand(-7, 7);
            const tx = pl.pos.x + ox + pl.vel.x * 0.4, tz = pl.pos.z + oz + pl.vel.z * 0.4;
            const ty = g.groundY(tx, tz, pl.pos.y + 1);
            g.combat.strike(new THREE.Vector3(tx, ty, tz), 0.95, a.radius!, this.dmg * a.dmg, a.color ?? 0x7ff0ff, this, this.kind === 'titan' ? 'crate' : 'bolt');
          });
        }
        break;
      }
      case 'ring': {
        this.endTele();
        const n = a.count ?? 1;
        for (let i = 0; i < n; i++) this.mobs.after(i * (a.interval ?? 0.8), this, () => {
          this.mobs.wave(this, a);
          g.cameraRig.shake(this.isBoss ? 0.5 : 0.2);
          g.sfx(this.isBoss ? 'boss_slam' : 'arc_pulse', { pos: this.pos });
          fx.dust(_v.set(this.pos.x, this.pos.y + 0.2, this.pos.z), 10, this.radius * 1.2);
        });
        break;
      }
      case 'summon': {
        const n = a.count ?? 2;
        g.sfx('boss_roar', { pos: this.pos });
        for (let i = 0; i < n; i++) {
          const ang = this.yaw + (i / n) * TAU + 0.5, r = this.radius + 3 + rand(0, 2);
          const brood = this.mech?.kind === 'brood';
          const {x,z} = brood && this.floor === null ? broodPost(g, this, ang, r)
            : {x:this.pos.x + Math.sin(ang) * r, z:this.pos.z + Math.cos(ang) * r};
          this.mobs.after(0.15 * i, this, () => {
            const m = this.mobs.spawn(a.summon!, { level: Math.max(1, this.level - (brood ? 1 : 2)), x, z, floor: this.floor ?? undefined, aggro: true, noLoot: true, xpMul: brood ? 0.1 : 0.25, leash: brood ? 60 : 400, hpMul: brood ? 0.4 : 1, scale: brood ? 0.62 : undefined, name: brood ? 'Mite Larva' : undefined });
            m.summoner = this;
            // A brood unpacked during a chase still guards its parent's
            // post on reset. A distant larva must not power the shell
            // from the other side of the quarry.
            if (brood && this.floor===null && m.pos.distanceToSquared(this.home)>7*7) {
              const post=broodPost(g,this,ang,3.6,this.home);
              m.home.set(post.x,g.terrain.h(post.x,post.z),post.z);
            }
            if (brood && this.pose.broodPacked !== undefined) this.pose.broodPacked = Math.max(0, this.pose.broodPacked - 1);
            fx.ring(m.pos, 3, 0x7ff0ff, 0.5, 2);
          });
        }
        break;
      }
      default: break;
    }
  }
  summoner: Mob | null = null;
  shoulderT = -9;
  private spinYaw = 0;
  private sweepEnd?: THREE.Vector3;

  private updateActive(a: AttackDef, dt: number, t: number, dist: number, toPlayer: number) {
    const g = this.mobs.game, pl = g.player, fx = g.fx;
    switch (a.type) {
      case 'leap': {
        // arc from start to the locked aim point
        const k = t * t * (3 - 2 * t);
        this.pos.x = lerp(this.startPos.x, this.aimPt.x, k); this.pos.z = lerp(this.startPos.z, this.aimPt.z, k);
        const d0 = Math.hypot(this.aimPt.x - this.startPos.x, this.aimPt.z - this.startPos.z);
        this.lift = Math.sin(t * Math.PI) * clamp(d0 * 0.3, 0.8, 3.5);
        this.vx = 0; this.vz = 0;
        if (t >= 1 && this.fired === 0) {
          this.fired = 1; this.lift = 0;
          // The arc has reached its mark. Sample that ground now, so
          // a downhill landing uses the same height as its warning.
          this.pos.y = this.ground();
          _v.set(this.pos.x, this.pos.y + 0.1, this.pos.z);
          if (this.elite || this.isBoss) fx.play('enemy.stamp',_v,undefined,a.color ?? 0xffae51,clamp(this.radius, .9, 1.45),a.radius!);
          else { fx.play('scrape',_v,undefined,0,.8); fx.ring(_v, a.radius!, a.color ?? 0xffa53a, .3, 1.5); }
          g.sfx('enemy_land', { pos: this.pos });
          const caught = (p: THREE.Vector3) => this.landingHits(a,p,this.pos);
          const from = this.teachingGuard ? g.combat.protectedRollFrom : g.combat.dodgeFrom;
          if (caught(pl.pos)) { this.hurt(a); g.cameraRig.shake(0.2); }
          else if (from && caught(from)) g.combat.evaded(this);
        }
        break;
      }
      case 'charge': {
        const sy = Math.sin(this.lockYaw), cy = Math.cos(this.lockYaw);
        const sp = a.length! / a.active;
        const travelled = Math.hypot(this.pos.x - this.startPos.x, this.pos.z - this.startPos.z);
        if (this.fired < 2 && travelled < a.length!) {
          // stop at walls
          _v.set(this.pos.x, this.pos.y + 0.7, this.pos.z); _d.set(sy, 0, cy);
          const hit = g.physics.raycast(_v, _d, this.radius + sp * dt + 0.3);
          const look = Math.max(1.5,this.radius+sp*dt);
          if (hit || (this.floor === null && g.terrain.h(this.pos.x + sy * look, this.pos.z + cy * look) - this.pos.y > look*.7)) {
            this.fired = 2; this.stT = a.active; // crash: end early, long recover
            fx.hitSparks(_v.addScaledVector(_d, this.radius), _d.clone().negate(), 0xffc46a, 1.5);
            g.cameraRig.shake(0.2); g.sfx('enemy_crash', { pos: this.pos });
          } else { this.pos.x += sy * sp * dt; this.pos.z += cy * sp * dt; }
          this.tick -= dt;
          if (this.tick <= 0) { this.tick = 0.07; fx.dust(_v.set(this.pos.x - sy * this.radius, this.pos.y + 0.07, this.pos.z - cy * this.radius), 1, this.elite ? 1.1 : .55); }
          if (this.fired === 0) {
            const caught = (p:THREE.Vector3) => {
              const dx=p.x-this.pos.x,dz=p.z-this.pos.z;
              const along=dx*sy+dz*cy, side=Math.abs(dx*cy-dz*sy);
              return along > -this.radius && along < this.radius + 1.2 && side < a.width! / 2 + 0.3 && Math.abs(p.y-this.pos.y)<2.2;
            };
            const ram=this.mech?.kind==='ram', from=ram && g.combat.protectedRollFrom;
            if (caught(pl.pos)) {
              this.fired = 1;
              // A pallet travelling through a successful hit runs over the
              // hero and under the lens. Brake on the forks. A dodge still
              // sends it past, and named rams retain their wall mechanic.
              if (this.hurt(a) && a.id === 'charge' && this.camp && !this.elite) {
                this.stT = a.active;
                this.knockX = -sy * 2.5; this.knockZ = -cy * 2.5;
              }
            } else if (from && caught(from)) {
              this.fired=1;g.combat.evaded(this);
            }
            if (ram && this.fired===1 && g.combat.canAnswer(this)) {
              // A timed sidestep trips the brake. Carry the mass forward
              // into the skid, keeping the forks within counter range.
              // Evading early still sends the machine down the full lane.
              this.stT=a.active;
              this.knockX=sy*7; this.knockZ=cy*7;
              _d.set(-sy,0,-cy);
              for (const side of [-1,1]) {
                const off=side*this.radius*.72;
                fx.play('scrape',_v.set(this.pos.x+cy*off,this.pos.y,this.pos.z-sy*off),_d,0,1.1);
              }
            }
          }
        }
        this.vx = 0; this.vz = 0;
        break;
      }
      case 'shot': {
        const n = a.count ?? 1, iv = a.interval ?? 0.1;
        while (this.fired < n && this.stT >= this.fired * iv) {
          this.fired++;
          const src = (this.rig.sockets.muzzle ?? this.rig.sockets.core).getWorldPosition(_v);
          // lead the target a little (a gunner against a ranged weapon fires down the lane it marked)
          const tt = dist / (a.speed ?? 20);
          if (this.role && this.laneL > 0) _v2.copy(this.aimPt).sub(src).normalize();
          else _v2.set(pl.pos.x + pl.vel.x * tt * 0.6, pl.pos.y + 1.0, pl.pos.z + pl.vel.z * tt * 0.6).sub(src).normalize();
          if (a.spread) { _v2.x += rand(-1, 1) * a.spread; _v2.y += rand(-1, 1) * a.spread * 0.5; _v2.z += rand(-1, 1) * a.spread; _v2.normalize(); }
          g.combat.enemyShot(src, _v2, a.speed ?? 20, this.dmg * a.dmg, a.radius ?? 0.3, a.color ?? 0xffb04a, this);
          fx.muzzle(src, _v2, a.color ?? 0xffb04a, 0.7);
          g.sfx(this.kind === 'riveter' || this.kind === 'foreman' ? 'rivet_shot' : 'enemy_shot', { pos: this.pos });
        }
        break;
      }
      case 'channel': {
        // a plumb laser held on the player: it tracks slowly, and only something solid in the way stops it
        this.yaw = dampAngle(this.yaw, toPlayer, 1.6, dt);
        const src = (this.rig.sockets.muzzle ?? this.rig.sockets.core).getWorldPosition(_v);
        _v2.set(pl.pos.x, pl.pos.y + 1.1, pl.pos.z);
        _d.copy(_v2).sub(src); const len = _d.length(); _d.multiplyScalar(1 / (len || 1));
        const facing = Math.abs(angleDiff(this.yaw, toPlayer)) < 0.35;
        const block = g.physics.raycast(src, _d, Math.min(len, a.length!));
        const reach = block ? block.dist : facing ? Math.min(len, a.length!) : a.length!;
        if (!facing) _d.set(Math.sin(this.yaw), _d.y, Math.cos(this.yaw)).normalize();
        _v2.copy(src).addScaledVector(_d, reach);
        fx.laser(src, _v2, a.color ?? 0xff4a3a, a.width!, !!block);
        if (this.tele) { const m = this.tele.mesh, l = Math.min(reach, a.length!) / 2; m.rotation.y = Math.atan2(_d.x, _d.z); m.scale.z = Math.max(0.5, l); m.position.set(src.x + _d.x * l, this.pos.y + 0.07, src.z + _d.z * l); }
        this.tick -= dt;
        if (this.tick <= 0) {
          this.tick = a.interval ?? 0.2;
          if (!block && facing && len < a.length!) {
            const hit = g.combat.hurtPlayer(this.dmg * a.dmg, this.pos, 0.6, this, true);
            if (hit) fx.emit(_v2, { count: 4, speed: [2, 5], life: [0.1, 0.25], size: [0.06, 0.12], color: 0xff6a4a, glow: 5, sprite: SP.STREAK, stretch: 0.07 });
          }
          g.sfx('arc_zap', { pos: this.pos, vol: 0.25 });
        }
        break;
      }
      case 'spin': {
        // a beam swung round the room: roll through it or be somewhere else
        const k = t * t * (3 - 2 * t);
        const yaw = this.spinYaw + (a.angle ?? TAU) * k * (this.flank > 0 ? 1 : -1);
        this.pose.sweepYaw = yaw - this.yaw;
        const sy = Math.sin(yaw), cy = Math.cos(yaw);
        // the beam stops at anything solid: the Warden's hall pillars are cover from it
        _d.set(sy, 0, cy);
        const r0 = this.radius + 0.2;
        _v2.set(this.pos.x, this.pos.y + 1, this.pos.z).addScaledVector(_d, r0);
        const block = g.physics.raycast(_v2, _d, a.length! - r0, RAY_WORLD);
        const reach = block ? r0 + block.dist : a.length!;
        _v2.set(this.pos.x + sy * reach, this.pos.y + 1.0, this.pos.z + cy * reach);
        (this.sweepEnd ??= new THREE.Vector3()).copy(_v2);
        if (block && Math.random() < dt * 30) fx.emit(_v2, { count: 2, speed: [2, 5], life: [0.1, 0.3], size: [0.06, 0.12], color: a.color ?? 0x7ff0ff, glow: 5, sprite: SP.STREAK, stretch: 0.07 });
        if (this.tele) {
          const lane = this.tele.mesh, half = reach / 2;
          lane.rotation.y = yaw;
          lane.scale.z = half;
          lane.position.set(this.pos.x + sy * half, this.pos.y + .07, this.pos.z + cy * half);
        }
        this.tick -= dt;
        const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z;
        const along = dx * sy + dz * cy, side = Math.abs(dx * cy - dz * sy);
        if (this.tick <= 0 && along > 0 && along < reach && side < a.width! / 2 + 0.4 && Math.abs(pl.pos.y - this.pos.y) < 2.4) {
          this.tick = a.interval ?? 0.4;
          this.hurt(a);
        }
        break;
      }
      case 'cone': {
        const r = a.radius!, ang = a.angle ?? 0.5;
        if (this.tele) { this.tele.mesh.rotation.y = this.yaw; this.tele.mesh.position.x = this.pos.x; this.tele.mesh.position.z = this.pos.z; }
        const src = (this.rig.sockets.muzzle ?? this.rig.sockets.core).getWorldPosition(_v);
        const elapsed = this.stT;
        const envelope = Math.max(.025, Math.min(1, elapsed*9, (a.active-elapsed)*9));
        const mouth = this.rig.sockets.muzzle.getWorldDirection(_d);
        drawWelderPlume(fx.ribbons,g.camera.position,src,mouth,this.yaw,r,ang,elapsed,envelope);
        // Emit secondary smoke at fixed time intervals (including slow frames).
        const packets = Math.floor(elapsed*23)-Math.floor(Math.max(0,elapsed-dt)*23);
        if (packets > 0) {
          const sweep = this.yaw + Math.sin(elapsed*5.1)*ang*.58;
          _d.set(Math.sin(sweep),-.03,Math.cos(sweep));
          _v2.copy(src).addScaledVector(_d,r*.74*envelope);
          fx.emit(_v2,{count:packets,additive:false,dir:_d,spread:.36,speed:[1.2,2.6],
            life:[.32,.53],up:.85,size:[.21,.39],grow:1.8,alpha:.23,color:0x716a5f,
            color2:0x484542,drag:2.0,sprite:SP.PUFF,spin:.7});
          if (Math.floor(elapsed*8)!==Math.floor(Math.max(0,elapsed-dt)*8))
            fx.emit(_v2,{count:1,dir:_d,spread:.55,speed:[1.6,3.5],life:[.19,.37],size:[.024,.043],
              color:0xf0a563,glow:1.3,gravity:4,sprite:SP.EMBER});
        }
        this.tick -= dt;
        if (this.tick <= 0) {
          this.tick = a.interval ?? 0.3;
          g.sfx('flame', { pos: this.pos, vol: 0.5 });
          const dx = pl.pos.x - this.pos.x, dz = pl.pos.z - this.pos.z, d = Math.hypot(dx, dz);
          if (d < r && Math.abs(angleDiff(this.yaw, Math.atan2(dx, dz))) < ang + 0.08 && Math.abs(pl.pos.y - this.pos.y) < 2.4) g.combat.hurtPlayer(this.dmg * a.dmg, this.pos, 0.5, this, true);
        }
        break;
      }
      default: break;
    }
    void toPlayer;
  }

  dispose() {
    this.endTele();
    this.mech?.dispose();
    this.mobs.game.scene.remove(this.rig.root);
    this.rig.dispose();
  }
}

/** A pack of commons with a home and a respawn clock. */
export class Camp {
  mobs: Mob[] = [];
  slots: Array<{ respawn: number; mob: Mob | null }> = [];
  live = false;
  constructor(public def: CampDef) { for (let i = 0; i < def.n; i++) this.slots.push({ respawn: 0, mob: null }); }
}
interface EliteSlot { def: EliteDef; mob: Mob | null; respawn: number }

/** Owns every robot: spawning by camp, AI ticks, attack tokens, waves, kills and loot. */
export class Mobs {
  list: Mob[] = [];
  /** Timber shoring is ground cover. The space between the walls stays open. */
  readonly cribs: DropCover[] = [];
  covered(eye: THREE.Vector3, target: THREE.Vector3, height: number) {
    if (dropBetween(this.game.cratefall?.cover,eye,target,height)) return true;
    if (!dropBetween(this.cribs,eye,target,height)) return false;
    // The shoring has a sloped shoulder and a culvert. A player standing
    // on either can see over it even when the ground route goes around.
    _eye.set(eye.x,eye.y+1.2,eye.z);
    _sight.set(target.x,target.y+height,target.z).sub(_eye);
    const length=_sight.length();
    return length>.05 && !!this.game.physics.raycast(_eye,_sight.divideScalar(length),length-.05,RAY_WORLD);
  }
  camps: Camp[] = CAMPS.map((c) => new Camp(c));
  elites: EliteSlot[] = ELITES.map((d) => ({ def: d, mob: null, respawn: 0 }));
  private attackers = new Set<Mob>();
  nearCamp: Camp | null = null;
  /** Camp patrols leave a named fight to the elite and its own summons.
   * A direct hit still earns a reply for the full retaliation window. */
  namedFight = false;
  /** Before the wedge is driven, dock traffic skirts the fallen deck.
   * Machines struck by the player still answer for their usual duration. */
  rescuing = false;
  private openingBeat = 0;
  private waves: Wave[] = [];
  private pending: Pending[] = [];
  private spawnQueue: Array<() => void> = [];
  /** false in the peaceful west / during cutscenes */
  playerHostile = true;
  /** interior clamp: keeps mobs inside a room */
  bounds: ((pos: THREE.Vector3, r: number) => void) | null = null;
  /** outdoor camps are suspended while inside an interior */
  outdoor = true;
  /**
   * Instanced fights held out in the open (the gauntlet, the Long Shift): while any says it holds the
   * player, the open world's robots do not hunt them, so nothing outside the activity shoots in.
   * Robots an activity spawns stand on a floor of their own (`floor` set) and are not affected.
   */
  instanced: Array<() => boolean> = [];
  /** Combat also asks before this frame's mob update, right as the player crosses the threshold. */
  get insideCourt() { return this.instanced.some((f) => f()); }
  /** an instanced fight holds the player this frame (from `instanced`, or any interior) */
  sealed = false;
  inCombat = 0;
  /** All active pursuers belong to ordinary outdoor camps. */
  campOnly = false;
  /** robots fighting the player last frame: a lone robot does not bother flanking */
  packSize = 0;
  /** seconds the player has stood (nearly) still while robots are on them */
  playerStill = 0;
  private scanT = 0;
  private arrows: WindupArrows;
  /** the finisher prompt and kill (made on the first update, once the interact system exists) */
  finishers: Finishers | null = null;

  constructor(public game: Game) { this.arrows = new WindupArrows(game); }
  /** a broken robot within `r` metres (Jury Rig) */
  brokenNear(p: { x: number; z: number }, r: number) { for (const m of this.list) if (m.alive && m.state === 'broken' && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < r) return true; return false; }
  /** a wind-up began: the off-screen arrow picks it up from the robot's state */
  warn(m: Mob) { void m; }
  private resistT = 0;
  /** an elite or boss shrugged off a stun or status (diminishing returns) */
  resist(m: Mob) {
    if (this.game.time - this.resistT < 0.6) return;
    this.resistT = this.game.time;
    m.center(_v);
    this.game.hud.damage({ x: _v.x, y: _v.y + m.height * 0.4 + 0.4, z: _v.z }, 'RESIST', 'miss');
  }

  spawn(kind: RobotKind, o: MobOpts): Mob {
    const m = new Mob(this, kind, o);
    this.list.push(m);
    return m;
  }
  after(t: number, owner: Mob | null, fn: () => void) { if (t <= 0) fn(); else this.pending.push({ t, fn, owner }); }
  canAttack(m: Mob) {
    if (m.isBoss || this.attackers.has(m)) return true;
    const camp = m.camp;
    // Supply-drop guards and wandering machines can join an occupied camp.
    // Every outdoor attacker shares the player's two readable openings.
    if (camp?.def.band === 1 && this.openingBeat > 0) return false;
    const limit = this.nearCamp || camp?.def.band === 1 ? 1 : 2;
    return this.attackers.size < limit;
  }
  claim(m: Mob) {
    this.attackers.add(m);
    // First fields: give a player time to recover and answer an attack.
    if (m.camp?.def.band !== 1) return;
    // A stationary player invites repeated leaps. Leave a breath after
    // those longer warnings at the teaching posts. Striking back still
    // shortens the wait via answerHit.
    if (m.camp.def.posts) this.openingBeat = this.playerStill > 1.6 ? 3.9 : 3.16;
    else this.openingBeat = m.camp.def.hi <= 2 ? 2.85 : 2.2;
  }
  answerHit() {
    // The first fields leave a long breath between attacks on a passer-by.
    // When the player fights back, let the next mite take its turn sooner.
    // The pack still shares one wind-up and the full dodge warning.
    this.openingBeat = Math.min(this.openingBeat, .3);
  }
  release(m: Mob) {
    // If the lead mite was stopped before landing its blow, a flanker can
    // take its turn sooner. A landed attack still earns a full recovery beat.
    if (this.attackers.delete(m) && m.camp?.def.band === 1 && m.state === 'windup') {
      this.openingBeat = Math.min(this.openingBeat, .65);
    }
  }
  countSummons(owner: Mob) { let n = 0; for (const m of this.list) if (m.summoner === owner && m.alive) n++; return n; }
  alertNear(src: Mob) {
    // Loose robots, summoned broods and event guards are never a camp.
    if (!src.camp || this.namedFight || this.rescuing && src.camp.def.band===2) return;
    let remaining = src.camp.def.band === 1 ? 3 : 4;
    for (const {mob} of src.camp.slots) if (mob?.alive && mob.aggro) remaining--;
    if (remaining <= 0) return;
    for (const slot of src.camp.slots) {
      const m = slot.mob;
      if (!m || m === src || !m.alive) continue;
      if (!m.aggro && m.state === 'idle' && Math.hypot(m.pos.x - src.pos.x, m.pos.z - src.pos.z) < 9) {
        m.aggro = true;
        if (--remaining <= 0) return;
      }
    }
  }
  wave(owner: Mob, a: AttackDef) {
    const g = this.game;
    const tele = g.fx.telegraph({ shape: 0, x: owner.pos.x, y: owner.pos.y, z: owner.pos.z, radius: 1, inner: 0.2, dur: 99, color: a.color ?? 0x7ff0ff, hold: true });
    tele.u.uT.value = 1;
    this.waves.push({ x: owner.pos.x, y: owner.pos.y, z: owner.pos.z, r: owner.radius, max: a.radius!, speed: a.speed ?? 9, dmg: owner.dmg * a.dmg, tele, hit: false, color: a.color ?? 0x7ff0ff, owner, note: owner.damageNote });
  }

  onKill(m: Mob) {
    // A kill may level the player before the boss script commits its flag,
    // remaining rewards and film. Nested saves must see the whole result.
    if (m.isBoss || m.elite) this.game.state.commitReward(() => this.settleKill(m));
    else this.settleKill(m);
  }
  private settleKill(m: Mob) {
    const g = this.game, st = g.state;
    this.release(m);
    const V = VARIANT[m.variant];
    // kill XP by how much robot it was (data/balance.ts); the grind adds streaks, camp clears and champions
    const base = mobKillXp({ level: m.level, kindHp: m.def.hp, variant: m.variant, boss: !!m.def.boss, xpMul: m.xpMul }, st.d.level);
    const xp = g.grind ? g.grind.onKill(m, base) : base;
    m.center(_v);
    const paid = st.rewardXp(xp);
    if (paid) {
      st.addXp(xp, 'kill');
      g.hud.damage({ x: _v.x, y: _v.y + 0.8, z: _v.z }, `+${paid} XP`, 'xp');
    }
    if (!m.noLoot) {
      const scrip = Math.round(killScrip(m.level) * V.scrip * (m.def.boss ? 10 : 1) * rand(0.8, 1.25));
      g.loot.scrip(_v, scrip, m.isBoss ? 1.6 : 1);
      const luck = m.variant === 'normal' ? 1 : m.variant === 'night' ? 1.3 : 2.5;
      for (const [id, p] of m.def.salvage) {
        const rolls = m.variant === 'elite' || m.variant === 'nightElite' || m.isBoss ? 3 : 1;
        for (let i = 0; i < rolls; i++) if (Math.random() < p * luck) g.loot.item(_v, id, 1, m.isBoss ? 1.5 : 1);
      }
      if (m.variant === 'elite' || m.variant === 'nightElite') { g.loot.item(_v, 'core', 1); if (Math.random() < 0.6) g.loot.item(_v, 'kit', 1); }
      else if (Math.random() < 0.06) g.loot.item(_v, 'kit', 1);
      else if (m.variant === 'rare') g.loot.item(_v, 'lens', 2);
      // a rare robot's salvage can tune the weapon in hand with a rolled trait; the player chooses (systems/grind.ts)
      if (m.variant === 'rare') g.grind?.rareSalvage(m);
    }
    const key = m.elite ? m.elite.id : m.kind;
    st.addKill(key);
    if (m.variant === 'rare') st.addKill('any:rare');
    if (m.variant === 'night' || m.variant === 'nightElite') st.addKill('any:night');
    st.events.emit('kill', { kind: m.kind, variant: m.variant, level: m.level, name: m.name, id: m.elite?.id });
    g.sfx(m.isBoss ? 'boss_death' : 'kill_pop', { pos: m.pos });
    m.onDeath?.();
  }
  finishDeath(m: Mob) {
    const g = this.game;
    m.center(_v);
    _v2.set(m.pos.x, m.pos.y, m.pos.z);
    g.fx.robotDeath(_v2, Math.min(4, m.height * 0.6), m.def.colors, m.def.glow);
    g.cameraRig.shake(m.isBoss ? 0.7 : m.variant === 'elite' ? 0.4 : 0.14);
    g.sfx('explode_small', { pos: m.pos });
    this.remove(m);
  }
  remove(m: Mob) {
    const i = this.list.indexOf(m);
    if (i >= 0) this.list.splice(i, 1);
    this.release(m);
    m.alive = false; m.targetable = false;
    m.dispose();
    if (m.camp) { const s = m.camp.slots.find((s) => s.mob === m); if (s) { s.mob = null; s.respawn = rand(28, 44); } }
    for (const e of this.elites) if (e.mob === m) { e.mob = null; e.respawn = e.def.respawn; }
  }
  /** Remove everything (entering/leaving interiors, respawn reset). */
  clear(filter?: (m: Mob) => boolean) {
    for (const m of [...this.list]) if (!filter || filter(m)) {
      const i = this.list.indexOf(m); if (i >= 0) this.list.splice(i, 1);
      this.release(m); m.alive = false; m.targetable = false; m.dispose();
      if (m.camp) { const s = m.camp.slots.find((s) => s.mob === m); if (s) s.mob = null; }
      for (const e of this.elites) if (e.mob === m) e.mob = null;
    }
    for (const w of this.waves) { w.tele.hold = false; w.tele.active = false; w.tele.mesh.visible = false; }
    this.waves.length = 0; this.pending.length = 0;
  }
  /** Drop aggro on everything and send it home (player died). */
  resetAggro() { for (const m of this.list) if (m.alive && !m.isBoss) { m.aggro = false; m.mending = true; if (m.state === 'chase') m.state = 'return'; } }

  /** A failed gate attempt ends without kill credit. Let the
   * normal nearby spawn pass put the complete machine back at its post. */
  resetGate(owner:Mob) {
    const post = this.elites.find(e=>e.mob===owner && e.def.gate);
    if (!post || !owner.alive) return;
    for (const m of [...this.list]) if (m.summoner===owner) this.remove(m);
    this.remove(owner);
    post.respawn=0;
    this.scanT=0;
  }

  /** Only an active job may request another attempt. Leave a queued spawn
   * reserved, and leave the normal clock alone once the objective is done. */
  jobElite(id: string) {
    const e = this.elites.find(s => s.def.id === id);
    if (e && !e.mob && e.respawn > 4 && e.respawn <= e.def.respawn) e.respawn = 4;
    return e;
  }

  private manageCamps(dt: number) {
    const g = this.game, p = g.player.pos, night = g.env.isNight();
    this.scanT -= dt;
    const scan = this.scanT <= 0;
    if (scan) this.scanT = 0.5;
    this.openingBeat = Math.max(0, this.openingBeat - dt);
    this.rescuing = this.outdoor && Math.hypot(p.x-SPAN.x,p.z-SPAN.z)<10 &&
      g.state.d.quests.q_bigpallet?.state==='active' && !!g.state.flag('shift_span') && !g.state.flag('shift_wedge');
    // Restrict this to the encounter grounds. Tagging a distant boss cannot
    // turn off ordinary camp encounters along the rest of the route.
    this.namedFight = false;
    if (!this.sealed) for (const e of this.elites) {
      const m = e.mob;
      if (m?.alive && m.aggro && Math.hypot(p.x - m.home.x, p.z - m.home.z) <= Math.min(m.leash, 32)) {
        this.namedFight = true; break;
      }
    }
    this.nearCamp = null;
    let nearest = 15;
    for (const c of this.camps) {
      const d = Math.hypot(c.def.x - p.x, c.def.z - p.z);
      const want = this.outdoor && d < 86 && (!c.def.night || night);
      if (want && c.def.band === 1 && d < nearest) { nearest = d; this.nearCamp = c; }
      const drop = !this.outdoor || d > 118 || (c.def.night && !night && d > 40);
      for (const s of c.slots) {
        if (s.respawn > 0) s.respawn -= dt;
        if (!scan) continue;
        if (s.mob) {
          if (drop && !s.mob.aggro) { const m = s.mob; this.remove(m); s.respawn = 0; }
        } else if (want && s.respawn <= 0 && d > 14 && this.spawnQueue.length < 4) {
          s.respawn = 9999; // reserved until the queued spawn runs
          this.spawnQueue.push(() => {
            const si = c.slots.indexOf(s), post = c.def.posts?.[si];
            const a = rand(0, TAU), r = Math.sqrt(Math.random()) * (post ? .6 : c.def.r);
            _v.set(c.def.x + (post?.[0]??0) + Math.cos(a)*r, 0, c.def.z + (post?.[1]??0) + Math.sin(a)*r);
            groundPost(g.terrain,_v);
            if (c.def.band===1) clearDrops(this.cribs,_v,.64);
            const {x,z} = _v;
            const lvl = Math.round(rand(c.def.lo - 0.49, c.def.hi + 0.49));
            const nightNow = g.env.isNight();
            const variant: RobotVariant = c.def.night || (nightNow && Math.random() < 0.4) ? 'night' : Math.random() < 0.06 ? 'rare' : 'normal';
            const kind = c.def.mix ? c.def.mix[si % c.def.mix.length] : c.def.kind;
            s.mob = this.spawn(kind, { level: clamp(lvl, c.def.lo, c.def.hi), variant, x, z, camp: c, slot:si,
              // The early mites survive an opening cut and have time to commit
              // to a tell before a second or third blow breaks their balance.
              hpMul: c.def.band === 1 && c.def.hi <= 2 ? 1.9 : 1 });
            s.respawn = 0;
          });
        }
      }
    }
    if (scan) {
      for (const e of this.elites) {
        if (e.respawn > 0) e.respawn -= 0.5;
        const d = Math.hypot(e.def.x - p.x, e.def.z - p.z);
        const allowed = this.outdoor && (!e.def.night || night);
        if (e.mob) { if ((!allowed || d > 130) && !e.mob.aggro) { const m = e.mob; this.remove(m); e.respawn = 0; } }
        else if (allowed && d < 95 && d > ELITE_SPAWN_ROOM && e.respawn <= 0) {
          e.respawn = 9999;
          this.spawnQueue.push(() => { e.mob = this.spawn(e.def.kind, { level: e.def.level, variant: e.def.variant, x: e.def.x, z: e.def.z, elite: e.def, hpMul: e.def.hpMul }); e.respawn = 0; });
        }
      }
    }
    // one rig build per frame keeps spawning hitch-free
    const job = this.spawnQueue.shift();
    if (job) job();
  }

  update(dt: number) {
    const g = this.game, pl = g.player, p = pl.pos;
    const court = !g.interior && this.insideCourt;
    if (court && !this.sealed) g.combat.clearShots();
    this.sealed = !!g.interior || court;
    this.manageCamps(dt);
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const q = this.pending[i];
      if (court && q.owner?.floor === null) { this.pending.splice(i, 1); continue; }
      q.t -= dt;
      if (q.t <= 0) { this.pending.splice(i, 1); if (!q.owner || q.owner.alive) q.fn(); }
    }
    let combat = 0, campOnly = true;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const m = this.list[i];
      const d = Math.hypot(m.pos.x - p.x, m.pos.z - p.z);
      if (d > 95 && !m.isBoss && m.state !== 'dead') { m.rig.root.visible = false; continue; }
      m.rig.root.visible = true;
      m.update(dt);
      if (m.alive && m.aggro && m.state !== 'return') {
        combat++;
        if (!m.camp || m.elite || m.summoner || m.isBoss || m.floor !== null) campOnly = false;
      }
    }
    this.inCombat = combat; this.packSize = combat; this.campOnly = combat > 0 && campOnly;
    this.playerStill = combat > 0 && !pl.dead && Math.hypot(pl.vel.x, pl.vel.z) < 1 && !pl.rolling ? this.playerStill + dt : 0;
    this.arrows.update();
    (this.finishers ??= new Finishers(g)).update(dt);
    // separation between mobs, and soft push against the player
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      if (!a.alive || a.state === 'active') continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j];
        if (!b.alive) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, rr = a.radius + b.radius;
        if (Math.abs(dx) > rr || Math.abs(dz) > rr) continue;
        const d = Math.hypot(dx, dz);
        if (d < rr && d > 1e-3) {
          const push = (rr - d) * 0.5, nx = dx / d, nz = dz / d;
          const wa = a.isBoss ? 0 : b.isBoss ? 1 : 0.5;
          a.stepGround(-nx * push * wa * 2, -nz * push * wa * 2);
          if (b.state !== 'active') b.stepGround(nx * push * (1 - wa) * 2, nz * push * (1 - wa) * 2);
        }
      }
      // player
      const dx = p.x - a.pos.x, dz = p.z - a.pos.z, rr = a.radius + 0.4, d = Math.hypot(dx, dz);
      // Shoulder Check: a roll through a robot slams it
      if (pl.rolling && d < rr + 0.3 && a.targetable && a.state !== 'spawn' && Math.abs(p.y - a.pos.y) < a.height && g.state.perk('shoulder') > 0 && g.time - a.shoulderT > 0.8) {
        a.shoulderT = g.time;
        g.combat.strikeTarget(a, 0.4, { source: 'melee', knock: 6, heavy: true, poise: 0.3 * a.staggerCap / Math.max(1, g.state.attackPower * 0.4), fromX: p.x, fromZ: p.z });
      }
      if (d < rr && d > 1e-3 && Math.abs(p.y - a.pos.y) < a.height && !pl.rolling && !pl.mode) {
        const push = rr - d, nx = dx / d, nz = dz / d;
        if (!a.isBoss) a.stepGround(-nx * push * .5, -nz * push * .5);
        pl.moveBy(_v.set(nx * push * (a.isBoss ? 1 : 0.5), 0, nz * push * (a.isBoss ? 1 : 0.5)), false);
      }
    }
    // A pack can squeeze an already resolved neighbour back into a drop.
    // Its rendered pose already used the first contact pass above.
    const drops = g.cratefall?.cover;
    if ((drops?.length || this.cribs.length) && !g.interior) for (const m of L) {
      if (!m.alive || m.floor !== null || !m.rig.root.visible) continue;
      clearDrops(drops,m.pos,m.radius,m.lift+m.fly);
      clearDrops(this.cribs,m.pos,m.radius,m.lift+m.fly);
    }
    // shockwave rings: jump or roll through them
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      if (court && (w.owner.floor === null || pl.dead)) {
        g.fx.endTelegraph(w.tele); this.waves.splice(i, 1); continue;
      }
      const prev = w.r;
      w.r += w.speed * dt;
      const t = w.tele;
      t.mesh.scale.set(w.r, 1, w.r); t.mesh.position.set(w.x, w.y + 0.09, w.z);
      t.u.uInner.value = Math.max(0, (w.r - 1.1) / w.r);
      t.u.uFade.value = clamp01((w.max - w.r) / 6 + 0.25);
      if (Math.random() < 0.6) { const a = rand(0, TAU); g.fx.emit({ x: w.x + Math.cos(a) * w.r, y: w.y + 0.2, z: w.z + Math.sin(a) * w.r }, { count: 1, speed: [0.5, 2], up: 2.5, life: [0.2, 0.45], size: [0.06, 0.12], color: w.color, glow: 4, sprite: SP.STREAK, stretch: 0.08 }); }
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (!w.hit && d >= prev - 0.5 && d <= w.r + 0.5 && Math.abs(p.y - w.y) < 0.9 && pl.grounded) {
        w.hit = true;
        g.combat.hurtPlayer(w.dmg, _v.set(w.x, w.y, w.z), 5, w.owner, false, w.note?.cause, w.note?.avoid);
      } else if (!w.hit && d < w.r - 0.6 && d > prev - 2 && !pl.grounded && Math.abs(p.y - w.y) < 5) {
        w.hit = true; g.combat.evaded();
      }
      if (w.r >= w.max || !w.owner.alive && w.r > w.max * 0.6) { t.hold = false; t.life = t.dur; this.waves.splice(i, 1); }
    }
  }
}
