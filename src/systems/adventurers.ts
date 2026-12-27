import { inCourierShot } from './courier';
import { cullBakedPose } from '../gfx/baked-cull';
import { hasModel } from '../gfx/models';
import * as THREE from 'three';
import { RAY_WORLD } from '../core/physics';
import { TAU, angleDiff, clamp, damp, dampAngle, Rng, smooth } from '../core/util';
import { CAMPS, ENEMIES, type CampDef } from '../data/enemies';
import { WEAPONS } from '../data/weapons';
import type { HorseRig, HoverboardRig, HumanAction, HumanPose, HumanoidRig, WeaponKind, WeaponModel } from '../entities/humanoid/types';
import type { RobotKind, RobotPose, RobotRig } from '../entities/robots/types';
import type { Game, System } from '../game';
import { BANDS, BAND_GATES, GAUNTLET, ROADS, bandAt, inTown, type Band } from '../world/layout';
import { CLEARINGS, followBends, forbidden, openField } from './adventurers/field';
import { TOWN_SPOTS, apprentice, conversation, courseNews, errand, faceLesson, paired, repairNews, townNews, type News, type Spot } from './adventurers/square';
import { ROSTER, type AdvDef } from './adventurers/roster';
import type { ZoneEvents } from './events';

/**
 * Simulated adventurers: about a dozen named characters with a class, a level, a title and gear,
 * living their own day in the zone. They hunt robots at camps that suit them (their own robots,
 * which the player can neither hit nor loot nor count), run or ride the roads between bands, see
 * the vendors and the contract board, sit on the plaza benches, drift into town after dark, get
 * out of storms, and head for a cratefall drop, where they fight the guards beside the player but
 * leave the opening to them.
 *
 * Off screen each one is a point moving along a route with a timer. Near the player the nearest
 * few get a model: up to two full rigs, the rest a baked stand-in, never more than MODEL_MAX in
 * all. Body, kit and weapon are one mesh (art/people/adv.py), so each is one draw either way; only
 * the nearest throws a shadow. Their robots are drawn only for the two nearest fights.
 *
 * For other systems: `addSpot` gives them a place in the field to sit or stand at (an outpost's
 * bench, its fire), and `stationAt` sends one there now.
 */

type Act = 'move' | 'hunt' | 'idle' | 'sit' | 'talk' | 'shop' | 'crate' | 'cheer';
interface Goal { act: Exclude<Act, 'move'>; x: number; z: number; yaw: number | null; dur: number; label: string; camp?: CampDef; covered?: boolean; journey?: string; seat?: number; face?: { x: number; z: number } }
interface Foe { kind: RobotKind; name: string; level: number; x: number; z: number; y: number; yaw: number; hp: number; st: 'spawn' | 'fight' | 'dead' | 'gone'; t: number; atkT: number; atk: number; rig: RobotRig | null; pose: RobotPose; hitT: number; noShadow?: boolean }
export interface Adv {
  def: AdvDef; n: number; first: string;
  x: number; y: number; z: number; yaw: number; speed: number;
  act: Act; goal: Goal | null; route: Array<[number, number]>; ri: number; t: number; mounted: boolean;
  // fight
  foe: Foe | null; swingT: number; combo: number; target: import('./mobs').Mob | null;
  // body
  rig: (HumanoidRig & { anim?: { phase: number }; bake?: () => THREE.BufferGeometry }) | null; weapon: WeaponModel | null; kind: WeaponKind;
  pose: HumanPose; proxy: THREE.Mesh | null;
  frames: { idle: THREE.BufferGeometry; walk: THREE.BufferGeometry[]; run: THREE.BufferGeometry[]; fight: THREE.BufferGeometry[]; sit: THREE.BufferGeometry } | null;
  lod: -1 | 0 | 2; gait: number; dist: number; horse: HorseRig | null; board: HoverboardRig | null; detail?: boolean; hPose: { time: number; speed: number; vy: number; grounded: boolean; turn: number; rear: number };
  // life
  act2: HumanAction; act2T: number; act2Dur: number; greeted: boolean; rayT: number; groundY: number;
  /** what they are up to, for chat and the inspect card */
  doing: string; band: number; lastSaid: number; partner: Adv | null;
  stop: number; acknowledgement: News | null; attentionT: number;
  backing: boolean;
}

/** The near form is for one body standing beside the hero; past FAR_CAP only the nearest few are drawn at all. */
const NEAR_IN = 6, NEAR_OUT = 7.5, FAR_CAP = 45, FAR_MAX = 4;
const MODEL_MAX = 7, FULL_MAX = 2, FULL_IN = 12, FULL_OUT = 14, SHOW = 62, FOE_MAX = 2, FOE_SHOW = 58, PLATE = 36, TITLE = 14;
const WALK = 1.7, RUN = 6.0, RIDE = 10.5;
const WALK_F = 6, RUN_F = 6, FIGHT_F = 4;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);

const plural = (n: string) => (/[^aeiou]y$/i.test(n) ? n.slice(0, -1) + 'ies' : n + 's');

function makePose(): HumanPose {
  return { time: 0, locomotion: 'ground', speed: 0, moveX: 0, moveZ: 0, vy: 0, landT: 9, weapon: 'none', drawn: false, action: null, actionT: 0, aimPitch: 0, lean: 0, rollT: 0, lookYaw: 0, lookPitch: 0, climbPhase: 0 };
}
const ROBOT_POSE = (): RobotPose => ({ time: 0, speed: 0, action: 'spawn', t: 0, aimYaw: 0, aimPitch: 0, charge: 0, damage: 0, phase: 1 });

// ---------------------------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------------------------
/** Town graph: the east gate, the plaza ring, the main street west. */
const TOWN_PTS: Array<[number, number]> = [[2, 0], [-6, 0], [-11, 0], [-13.6, 4.8], [-17.6, 7.6], [-22, 8.7], [-26.4, 7.6], [-30, 4.5], [-33, 0], [-31.5, -4.6], [-27, -7.6], [-22, -8.6], [-17, -7.6], [-13.6, -4.8], [-39, 0], [-48, 0], [-60, 0]];
const TOWN_EDGES: Array<[number, number]> = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 2], [8, 14], [14, 15], [15, 16]];
function clearBasin(x: number, z: number, tx: number, tz: number) {
  const dx = tx - x, dz = tz - z;
  const t = clamp(-((x + 22) * dx + z * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(x + 22 + dx * t, z + dz * t) > 6.3;
}

interface Node { x: number; z: number; nb: Array<[number, number]> }
function buildGraph(): Node[] {
  const nodes: Node[] = [];
  const at = (x: number, z: number) => {
    let i = nodes.findIndex((n) => Math.hypot(n.x - x, n.z - z) < 4);
    if (i < 0) { nodes.push({ x, z, nb: [] }); i = nodes.length - 1; }
    return i;
  };
  const link = (a: number, b: number) => { if (a === b) return; const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); nodes[a].nb.push([b, d]); nodes[b].nb.push([a, d]); };
  const town = TOWN_PTS.map(([x, z]) => at(x, z));
  for (const [a, b] of TOWN_EDGES) link(town[a], town[b]);
  // the east half's roads and trails, minus the legs into the gauntlet and the Titan's yard
  for (const r of ROADS) {
    let prev = -1;
    for (const [x, z] of r.pts) {
      if (x < 9 || forbidden(x, z)) { prev = -1; continue; }
      const i = at(x, z);
      if (prev >= 0) link(prev, i);
      prev = i;
    }
  }
  link(town[0], at(10, 0));
  return nodes;
}

// ---------------------------------------------------------------------------------------------
export class Adventurers implements System {
  list: Adv[] = [];
  group = new THREE.Group();
  private graph = buildGraph();
  private foePool = new Map<RobotKind, RobotRig[]>();
  private liveFoes = 0;
  private horses: HorseRig[] = [];
  private buildQ: Adv[] = [];
  private poi: Array<{ id: string; x: number; z: number; icon: string; label: string; color: string; minor: boolean; show: () => boolean }> = [];
  private crateTake = new Set<Adv>();
  /** hooks for the chat: something worth saying happened */
  onSay: ((topic: string, a: Adv, ctx?: Record<string, string | number>) => void) | null = null;
  private readonly random: Rng;
  private news: News | null;
  private courier?: THREE.Object3D;
  private witness: Adv | null = null;
  private spottedAt = -Infinity;
  private courierCheck = 0;
  private nextGreeting = 0;
  private time = 0;
  /** hide everything of ours (measurement) */
  hidden = false;

  constructor(private game: Game, private events: ZoneEvents | null) {
    const g = game;
    // Keep the crowd's dice independent of loot rolls, combat and rendering.
    this.random = new Rng(412 + Math.floor(g.state.d.playTime / 120));
    const st = g.state;
    this.news = townNews(st) ?? courseNews(st) ?? repairNews(st);
    st.events.on('flag', ({ key }) => {
      if (key === 'shift_chapter' || key === 'shift_bell' || key === 'gate_g12') this.news = townNews(st);
      if (key === 'shift_load_test' && st.flag(key)) {
        this.news = { gesture: 'nod', label: 'checking your load test figures. A whole tonne on one wedge.' };
      }
      if (key === 'clock_repair') this.news = st.flag('shift_bell') ? townNews(st) : repairNews(st);
    });
    st.events.on('course', ({ id, pb }) => {
      if (pb) this.news = courseNews(st, id) ?? this.news;
    });
    g.scene.add(this.group);
    this.group.name = 'adventurers';
    ROSTER.forEach((def, n) => {
      const a: Adv = {
        def, n, first: def.name.split(' ')[0], x: 0, y: 0, z: 0, yaw: this.random.range(0, TAU), speed: 0, act: 'idle', goal: null, route: [], ri: 0, t: 0, mounted: false,
        foe: null, swingT: this.random.range(0, 1), combo: 0, target: null,
        rig: null, weapon: null, kind: WEAPONS[def.weapon].kind, pose: makePose(), proxy: null, frames: null, lod: -1, gait: this.random.range(0, 1), dist: 999, horse: null, board: null,
        hPose: { time: 0, speed: 0, vy: 0, grounded: true, turn: 0, rear: 0 },
        act2: null, act2T: 0, act2Dur: 0, greeted: false, rayT: this.random.range(0, 1), groundY: 0,
        doing: '', band: 0, lastSaid: -999, partner: null,
        stop: 0, acknowledgement: null, attentionT: 0, backing: false,
      };
      this.list.push(a);
      // start somewhere their day would have them: hunting by day, in town by night
      this.decide(a, true);
      const p = this.poiFor(a); this.poi.push(p); g.pois.push(p);
    });
    if (this.events) {
      this.events.on.on('start', () => this.crateCall());
      this.events.on.on('land', () => this.crateCall());
      this.events.on.on('open', () => this.crateDone(true));
      this.events.on.on('expire', () => this.crateDone(false));
    }
    g.plateFns.push(() => this.plates());
    // a contact shadow under everybody drawn. gfx/contact.ts gathers the hero, robots and townsfolk once a
    // frame; ours go on the end of the same batch (one draw for all), so nobody floats where the sun throws nothing
    const contact = g.contact as { gather(w: unknown): void; add(src: { x: number; z: number; floor: number; radius: number; lift: number }, cam: THREE.Vector3): void; end(): void } | undefined;
    if (contact?.gather && contact.add && contact.end) {
      const gather = contact.gather.bind(contact);
      contact.gather = (w: unknown) => {
        gather(w);
        if (g.interior || this.hidden) return;
        const cam = g.camera.position;
        for (const a of this.list) if (a.lod >= 0) contact.add({ x: a.x, z: a.z, floor: a.y, radius: a.mounted && !a.board ? 0.9 : 0.42, lift: a.board ? 0.34 : 0 }, cam);
        contact.end();
      };
    }
    g.addSystem(this);
  }

  private poiFor(a: Adv) {
    const g = this.game, self = this;
    return { id: 'adv_' + a.def.id, get x() { return a.x; }, get z() { return a.z; }, icon: 'char', label: `${a.def.name} (${a.def.level})`, color: '#7dffb0', minor: true,
      show: () => !g.interior && !self.hidden } as unknown as { id: string; x: number; z: number; icon: string; label: string; color: string; minor: boolean; show: () => boolean };
  }

  // ------------------------------------------------------------------ routes
  private nearestNode(x: number, z: number): number {
    const b = bandAt(x, z)?.id ?? 0, east = x > 9;
    let best = -1, bd = 1e9;
    this.graph.forEach((n, i) => {
      if ((n.x > 9) !== east) return;
      const d = Math.hypot(n.x - x, n.z - z);
      // a node on another band's side of a ridge only counts when it is right there (a gate)
      if (east && b) { const nb = bandAt(n.x, n.z)?.id ?? 0; if (nb !== b && nb !== 0 && d > 26) return; }
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  private path(x0: number, z0: number, x1: number, z1: number): Array<[number, number]> {
    // In town only cut the corner if it misses the basin. Out in the
    // field keep the first bend too, even when a shortcut looks quicker.
    if (x0 < 4 && x1 < 4 && Math.hypot(x1 - x0, z1 - z0) < 14 &&
      inTown(x0, z0) === inTown(x1, z1) && clearBasin(x0, z0, x1, z1)) return [[x1, z1]];
    const a = this.nearestNode(x0, z0), b = this.nearestNode(x1, z1);
    if (a < 0 || b < 0) return [[x1, z1]];
    // Dijkstra on a few dozen nodes
    const N = this.graph.length, dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    dist[a] = 0;
    for (;;) {
      let u = -1, ud = Infinity;
      for (let i = 0; i < N; i++) if (!done[i] && dist[i] < ud) { ud = dist[i]; u = i; }
      if (u < 0 || u === b) break;
      done[u] = 1;
      for (const [v, w] of this.graph[u].nb) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
    const out: Array<[number, number]> = [];
    for (let i = b; i >= 0; i = prev[i]) { out.unshift([this.graph[i].x, this.graph[i].z]); if (i === a) break; }
    // skip the first node when it is behind us
    if (x0 < 4 && out.length > 1) { const [ax, az] = out[0], [bx, bz] = out[1]; if (Math.hypot(bx - x0, bz - z0) < Math.hypot(bx - ax, bz - az) && clearBasin(x0, z0, bx, bz)) out.shift(); }
    // Leave the centre studs free. Inbound and outbound feet take opposite
    // sides of the arch and continue on the shoulder of the haul road.
    const side = x1 > x0 ? -1 : 1;
    for (const p of out) {
      if (p[1] === 0 && p[0] <= 34) p[1] = side * (p[0] >= -11 ? 1.55 : 1.1);
    }
    out.push([x1, z1]);
    return followBends(x0, z0, out);
  }
  private routeLen(a: Adv) { let l = 0, px = a.x, pz = a.z; for (let i = a.ri; i < a.route.length; i++) { const [x, z] = a.route[i]; l += Math.hypot(x - px, z - pz); px = x; pz = z; } return l; }

  // ------------------------------------------------------------------ what next
  /** Camps that suit a level: their own band first, a step either side now and then. */
  private campsFor(a: Adv, night: boolean): CampDef[] {
    const L = a.def.level;
    const ok = CAMPS.filter((c) => c.lo <= L + 1 && c.hi >= L - 3 && !forbidden(c.x, c.z) && (night || !c.night));
    return ok.length ? ok : CAMPS.filter((c) => c.band === 1 && !c.night);
  }
  private reserved(x: number, z: number, a: Adv, space: number) {
    return this.list.some(b => b !== a && b.goal && Math.hypot(b.goal.x - x, b.goal.z - z) < space);
  }
  private huntGoal(a: Adv, night: boolean): Goal | null {
    const camps = this.campsFor(a, night);
    // One familiar face stays in the Fields while both beginners are
    // still learning the way out. Later he can move on to the Docks.
    const patrol = !a.goal && a.def.id === 'dace' && !night ? camps.filter(c => c.band === 1) : [];
    const local = camps.filter(c => c.band === bandAt(a.x, a.z)?.id);
    const first = this.random.pick(patrol.length ? patrol : local.length && this.random.chance(.7) ? local : camps);
    const start = camps.indexOf(first);
    for (let i = 0; i < camps.length; i++) {
      const c = camps[(start + i) % camps.length];
      let best: Goal | null = null, distance = Infinity;
      for (const [x, z, dx, dz] of CLEARINGS[c.band]) {
        const d = Math.hypot(x - c.x, z - c.z);
        if (d >= distance || this.reserved(x, z, a, 14) || Math.hypot(x - a.x, z - a.z) < 6) continue;
        distance = d;
        best = { act: 'hunt', x, z, yaw: Math.atan2(dx, dz), dur: this.random.range(110, 260),
          label: `hunting ${plural(ENEMIES[c.kind].name)}`, camp: c, face: { x: x + dx, z: z + dz } };
      }
      if (best) return best;
    }
    return null;
  }
  /** Places in the field (an outpost's benches, its fire) where adventurers sit or stand a while. */
  private fieldSpots: Spot[] = [];
  /**
   * Offer a place to rest in the field. `act` 'sit' needs a seat about 0.45 m above the ground at the
   * point (they face `yaw`); 'idle' stands. Adventurers hunting in that band drop by between hunts.
   */
  addSpot(s: { x: number; z: number; yaw: number; act: 'sit' | 'idle'; label: string }) { this.fieldSpots.push({ ...s }); }
  /**
   * Send somebody to sit or stand at a point now: the nearest who is free, or the one named by id.
   * They walk (or ride) there, stay `dur` seconds, then go back to their day. Returns who went.
   */
  stationAt(x: number, z: number, yaw: number, act: 'sit' | 'idle', label: string, dur = 120, id?: string): Adv | null {
    const free = this.list.filter((a) => (id ? a.def.id === id : a.goal?.act !== 'crate' && !this.crateTake.has(a)));
    const a = free.sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
    if (!a) return null;
    a.stop = -1;
    this.depart(a, { act, x, z, yaw, dur, label });
    return a;
  }
  private depart(a: Adv, goal: Goal, boot = false) {
    if (a.foe) { this.releaseFoe(a.foe); a.foe = null; }
    if (a.partner) {
      a.partner.partner = null;
      if (a.partner.act === 'talk') a.partner.doing = a.partner.goal!.label;
      a.partner = null;
    }
    if (goal.act !== 'crate') this.crateTake.delete(a);
    if (this.witness === a) this.witness = null;
    a.target = null; a.act2 = null; a.acknowledgement = null; a.backing = false;
    a.goal = goal;
    a.band = bandAt(goal.x, goal.z)?.id ?? 0;
    a.ri = 0; a.t = 0;
    if (boot) {
      a.x = goal.x; a.z = goal.z; a.y = this.game.terrain.h(a.x, a.z) + (inTown(a.x, a.z) ? .06 : 0);
      a.groundY = a.y; a.route = []; a.act = goal.act;
      if (goal.yaw !== null) a.yaw = goal.yaw;
      if (goal.act === 'hunt') this.newFoe(a, true);
      if (a.stop < 0) a.t = this.random.range(0, goal.dur * .7);
    } else {
      a.route = this.path(a.x, a.z, goal.x, goal.z); a.act = 'move';
      a.mounted = !!a.def.rides && a.x > 18 && this.routeLen(a) > 150;
      if (!a.mounted) this.dropHorse(a);
    }
    a.doing = a.act === 'move' ? goal.journey ?? 'on the way · ' + goal.label : goal.label;
    if (goal.act === 'talk') {
      const partner = this.list.find(b => b !== a && !b.partner && b.goal?.act === 'talk' && Math.hypot(b.goal.x - goal.x, b.goal.z - goal.z) < 3.5);
      if (partner) { a.partner = partner; partner.partner = a; }
    }
  }
  private freeSpot(spots: Spot[], a: Adv): Spot | null {
    const free = spots.filter(s => this.available(s, a));
    // Finish a conversation pair before filling another bench.
    const companion = free.find(s => s.act === 'talk' &&
      this.list.some(b => b !== a && !b.partner && b.goal?.act === 'talk' && Math.hypot(b.goal.x - s.x, b.goal.z - s.z) < 3.5));
    return companion ?? (free.length ? this.random.pick(free) : null);
  }
  private available(s: Spot, a: Adv) {
    return !this.reserved(s.x, s.z, a, 2.3) &&
      !this.game.npcs?.list?.some((n: { hidden: boolean; x: number; z: number }) => !n.hidden && Math.hypot(n.x - s.x, n.z - s.z) < 1.6);
  }

  decide(a: Adv, boot = false) {
    const g = this.game, night = g.env.isNight(), storm = g.env.weather === 'storm' || g.env.weather === 'rain' && this.random.chance(.3);
    const ev = this.events?.ev;
    if (!boot && ev && (ev.phase === 'inbound' || ev.phase === 'guarded' || ev.phase === 'clear') && this.wantsCrate(a) && this.sendToDrop(a)) return;

    // Once they have actually been out, each has a different stop on
    // the way home. No teleporting or queuing for a place already taken.
    const returning = a.act === 'hunt' && !boot;
    const round = apprentice(a.def.id, returning ? -1 : a.stop, g.state);
    if (round && !storm && !night && (boot || returning || a.stop > 0 && inTown(a.x, a.z)) && this.available(round, a)) {
      a.stop = returning ? -1 : a.stop + 1;
      this.depart(a, round, boot);
      return;
    }
    a.stop = -1;
    const town = inTown(a.x, a.z);
    const shelter = storm && !a.def.night;
    const rest = night && !a.def.night && this.random.chance(.85);
    const errandDue = !boot && !night && this.random.chance(town ? .12 : .22);
    if (shelter || rest || errandDue) {
      const s = this.freeSpot(TOWN_SPOTS.filter(s => shelter ? s.covered : rest || s.act === 'shop' || s.act === 'talk'), a);
      if (s) {
        const label = shelter ? 'waiting out the rain ' + (s.act === 'shop' ? 'under the shop awning' : s.label) : errand(s, a, g.state);
        this.depart(a, { ...s, label, dur: rest || shelter ? this.random.range(60, 135) : this.random.range(21, 43) }, boot);
        return;
      }
    }
    if (!boot && this.fieldSpots.length && this.random.chance(.22)) {
      const here = bandAt(a.x, a.z)?.id;
      const s = this.freeSpot(this.fieldSpots.filter(s => bandAt(s.x, s.z)?.id === here), a);
      if (s) { this.depart(a, { ...s, dur: this.random.range(40, 90) }); return; }
    }
    const goal = this.huntGoal(a, night);
    if (goal) this.depart(a, goal, boot);
    else {
      const s = this.freeSpot(TOWN_SPOTS, a);
      if (s) this.depart(a, { ...s, dur: 20 }, boot);
      else if (a.goal) a.goal.dur += 15;
    }
  }
  private wantsCrate(a: Adv): boolean {
    const ev = this.events?.ev;
    if (!ev) return false;
    const b = ev.band, L = a.def.level;
    if (L < b.lo - 2 || L > b.hi + 8) return false;
    if (this.crateTake.size >= 2) return false;
    // close enough to make it before it is gone
    return Math.hypot(a.x - ev.x, a.z - ev.z) < 260;
  }
  private sendToDrop(a: Adv) {
    const ev = this.events!.ev!, p = this.game.player.pos;
    // First cover the flank away from the approach, then the opposite
    // flank. Do not occupy the opening circle, even on a crowded drop.
    const side = Math.atan2(p.z - ev.z, p.x - ev.x) + (this.crateTake.size ? -1 : 1) * 1.65;
    for (let i = 0; i < 14; i++) {
      const angle = side + i * 2.4, x = ev.x + Math.cos(angle) * 7, z = ev.z + Math.sin(angle) * 7;
      if (this.reserved(x, z, a, 5) || !openField(this.game, x, z, 2.5) || bandAt(x, z)?.id !== ev.band.id || Math.hypot(x - p.x, z - p.z) < 4) continue;
      a.stop = -1;
      this.crateTake.add(a);
      this.depart(a, { act: 'crate', x, z, yaw: null, dur: 240, label: 'watching the drop’s flank', face: { x: ev.x, z: ev.z } });
      return true;
    }
    return false;
  }
  private crateCall() {
    const ev = this.events?.ev;
    if (!ev) return;
    const cands = this.list.filter(a => !this.crateTake.has(a) && this.wantsCrate(a) && a.act !== 'crate')
      .sort((p, q) => Math.hypot(p.x - ev.x, p.z - ev.z) - Math.hypot(q.x - ev.x, q.z - ev.z));
    for (const a of cands) {
      if (this.crateTake.size >= 2) break;
      if (this.sendToDrop(a) && this.crateTake.size === 1) this.onSay?.('crate_go', a, { band: ev.band.name });
    }
  }
  /** A few who fit go and watch something from a distance (a sighted elite): they never engage it. */
  converge(x: number, z: number, label: string, minLevel: number, n: number, dur: number) {
    const cands = this.list.filter((a) => a.def.level >= minLevel && a.goal?.act !== 'crate' && !a.mounted && Math.hypot(a.x - x, a.z - z) < 230)
      .sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)).slice(0, n);
    for (const a of cands) {
      for (let k = 0; k < 14; k++) {
        const an = Math.atan2(a.z - z, a.x - x) + this.random.range(-1.25, 1.25), r = this.random.range(24, 32);
        const gx = x + Math.cos(an) * r, gz = z + Math.sin(an) * r;
        if (this.reserved(gx, gz, a, 8) || !openField(this.game, gx, gz, 4) || bandAt(gx, gz) !== bandAt(x, z)) continue;
        a.stop = -1;
        this.depart(a, { act: 'idle', x: gx, z: gz, yaw: Math.atan2(x - gx, z - gz), dur, label, face: { x, z } });
        break;
      }
    }
    return cands.filter(a => a.goal?.label === label);
  }
  /** Everyone whose goal starts with this label moves on to something else. */
  release(label: string) { for (const a of this.list) if (a.goal?.label.startsWith(label)) this.decide(a); }
  private crateDone(opened: boolean) {
    for (const a of this.crateTake) {
      if (a.act === 'crate') {
        a.target = null; a.act2 = null;
        a.doing = opened ? 'checking the latch for missing fingers' : 'watching the freight go back up';
        a.goal!.dur = Math.min(a.goal!.dur, a.t + this.random.range(6, 14));
      }
      else if (a.act === 'move' && a.goal?.act === 'crate') this.decide(a);
    }
    const who = [...this.crateTake].filter((a) => a.act === 'crate');
    if (opened && who.length) {
      const nearest = who.sort((a, b) => a.dist - b.dist)[0];
      if (nearest.dist < 14) this.recognize(nearest, { gesture: 'cheer', label: 'giving you the all-clear. Both hands accounted for.' });
    }
    this.crateTake.clear();
  }

  // ------------------------------------------------------------------ the phantom fight
  private newFoe(a: Adv, boot = false) {
    const c = a.goal?.camp;
    if (!c) return;
    const kinds = c.mix ?? [c.kind], kind = this.random.pick(kinds);
    const mark = a.goal!, end = mark.face!;
    const ranged = a.kind === 'bow' || a.kind === 'crossbow' || a.kind === 'rifle';
    const k = ranged ? 1 : this.random.range(.36, .48);
    const x = mark.x + (end.x - mark.x) * k, z = mark.z + (end.z - mark.z) * k;
    const level = clamp(Math.round(this.random.range(c.lo - 0.4, c.hi + 0.4)), c.lo, c.hi);
    const night = this.game.env.isNight() && this.random.next() < 0.4;
    a.doing = 'hunting ' + plural(ENEMIES[kind].name);
    a.foe = { kind, name: (night ? 'Night Shift ' : '') + ENEMIES[kind].name, level, x, z, y: this.game.terrain.h(x, z), yaw: Math.atan2(a.x - x, a.z - z), hp: boot ? this.random.range(0.3, 1) : 1, st: boot ? 'fight' : 'spawn', t: 0, atkT: this.random.range(1, 2.5), atk: 0, rig: null, pose: ROBOT_POSE(), hitT: 0 };
  }
  private takeFoeRig(f: Foe): boolean {
    if (f.rig) return true;
    if (this.liveFoes >= FOE_MAX) return false;
    const pool = this.foePool.get(f.kind) ?? [];
    let rig = pool.pop();
    if (!rig) { try { rig = this.game.makeRobot(f.kind, { variant: f.name.startsWith('Night') ? 'night' : 'normal' }); } catch { return false; } }
    rig.root.visible = true;
    rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false; });
    this.group.add(rig.root);
    f.rig = rig; this.liveFoes++;
    return true;
  }
  private releaseFoe(f: Foe) {
    if (!f.rig) return;
    f.rig.root.visible = false; f.rig.root.removeFromParent();
    const pool = this.foePool.get(f.kind) ?? [];
    if (pool.length < 2) { pool.push(f.rig); this.foePool.set(f.kind, pool); } else f.rig.dispose();
    f.rig = null; this.liveFoes--;
  }
  /** Private robots lose HP. A real guard only flashes, never losing HP or changing its target. */
  private strike(a: Adv) {
    const g = this.game, ranged = a.kind === 'bow' || a.kind === 'crossbow' || a.kind === 'rifle';
    const tgt = a.target;
    const near = a.lod >= 0 && a.dist < FOE_SHOW && !!(tgt || a.foe?.rig) && !g.interior &&
      !g.cameraRig.cine && !g.combat.inCombat && !g.combat.aiming && !this.hidden;
    let tx: number, ty: number, tz: number;
    if (tgt) {
      if (!tgt.alive || !near) return;
      tgt.center(_v); tx = _v.x; ty = _v.y; tz = _v.z;
      // the guard is the player's: their blows land as sparks and a flinch, never as damage, kills or loot
      tgt.flash = Math.max(tgt.flash, 0.35);
    } else if (a.foe && a.foe.st === 'fight') {
      const f = a.foe;
      tx = f.x; ty = f.y + (f.rig ? f.rig.height * 0.55 : 0.8); tz = f.z;
      f.hp -= ranged ? this.random.range(0.09, 0.15) : this.random.range(0.1, 0.17);
      f.hitT = 0.18;
      if (f.rig) for (const m of f.rig.materials) m.flash.value.w = 0.8;
      if (f.hp <= 0) { f.st = 'dead'; f.t = 0; if (near) { _v.set(f.x, f.y, f.z); g.fx.robotDeath(_v, f.rig ? Math.min(3, f.rig.height * 0.6) : 1, ENEMIES[f.kind].colors, ENEMIES[f.kind].glow); g.sfx('kill_pop', { pos: _v, vol: 0.5 }); } }
    } else return;
    if (!near) return;
    _v.set(tx, ty, tz);
    if (ranged) {
      if (a.lod !== 0) return; // proxy weapons have no live muzzle
      const muzzle = a.weapon?.muzzle ?? a.weapon?.tip;
      if (!muzzle) return;
      muzzle.getWorldPosition(_v2);
      g.fx.beam(_v2, _v, a.kind === 'rifle' ? 0xffe2a0 : 0xcff6ff, a.kind === 'rifle' ? 0.06 : 0.04, 0.09, 0, 3);
      g.sfx(a.kind === 'rifle' ? 'rifle_fire' : a.kind === 'bow' ? 'bow_release' : 'xbow_fire', { pos: _v2, vol: 0.32 });
    } else g.sfx(a.kind === 'spear' ? 'spear_thrust' : 'swing_light', { pos: _v, vol: 0.3 });
    _v2.set(a.x - tx, 0.3, a.z - tz).normalize();
    g.fx.hitSparks(_v, _v2, 0xffc46a, 0.55);
    g.sfx('hit_metal_light', { pos: _v, vol: 0.3, delay: ranged ? 0.05 : 0 });
  }

  // ------------------------------------------------------------------ bodies
  private build(a: Adv) {
    const g = this.game;
    if (!g.human?.makeHumanoid) return;
    const rig = g.human.makeHumanoid(a.def.look) as Adv['rig'] & HumanoidRig;
    for (const m of rig.materials) m.wholeBodyFade = true;
    a.rig = rig;
    // an adventurer's weapon is part of the model and comes with the rig; anybody else's is a model of its own
    a.weapon = rig.weapon ?? (g.human.makeWeaponModel(a.def.weapon) as WeaponModel);
    if (!rig.weapon) rig.setWeapon(a.weapon);
    a.weapon.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false; });
    rig.setShadow?.(false); rig.setDetail?.(false);
    rig.root.visible = false;
    this.group.add(rig.root);
    // the far stand-in: a handful of baked poses
    const p = a.pose, keep = { ...p };
    const snap = () => rig.bake!();
    const settle = (dt: number) => { p.time += dt; rig.update(dt, p); };
    p.weapon = a.kind; p.drawn = false; p.action = null; p.speed = 0; p.moveZ = 0; p.locomotion = 'ground';
    settle(0.3); settle(0.3);
    const idle = snap();
    const cycle = (speed: number, n: number) => {
      p.speed = speed; p.moveZ = 1; settle(0.3); settle(0.3);
      const out: THREE.BufferGeometry[] = [];
      for (let k = 0; k < n; k++) { if (rig.anim) rig.anim.phase = k / n; settle(0.002); out.push(snap()); }
      p.speed = 0; p.moveZ = 0;
      return out;
    };
    const walk = cycle(WALK, WALK_F), run = cycle(RUN, RUN_F);
    p.drawn = true; settle(0.3);
    const fight: THREE.BufferGeometry[] = [];
    const [act, hold] = this.attackOf(a, 0);
    for (let k = 0; k < FIGHT_F; k++) { p.action = act; p.actionT = hold ? 0.6 + 0.4 * (k / FIGHT_F) : k / FIGHT_F; settle(0.12); fight.push(snap()); }
    p.action = null; p.drawn = false; p.locomotion = 'sit'; settle(0.3); settle(0.3);
    const sit = snap();
    Object.assign(p, keep); p.locomotion = 'ground'; settle(0.3);
    a.frames = { idle, walk, run, fight, sit };
    const proxy = new THREE.Mesh(idle, rig.materials[0]);
    proxy.castShadow = false; proxy.receiveShadow = true; proxy.visible = false; proxy.name = 'adv-' + a.def.id;
    cullBakedPose(proxy);
    this.group.add(proxy);
    a.proxy = proxy;
  }
  /** What a swing of theirs looks like: the action, and whether it is a held draw (bow, rifle aim). */
  private attackOf(a: Adv, combo: number): [HumanAction, boolean] {
    switch (a.kind) {
      case 'sword': return [(['sword1', 'sword2', 'sword3'] as const)[combo % 3], false];
      case 'spear': return [(['spear1', 'spear2', 'spear3'] as const)[combo % 3], false];
      case 'bow': return ['bowRelease', false];
      case 'crossbow': return [combo % 3 === 2 ? 'xbowReload' : 'xbowFire', false];
      case 'rifle': return ['rifleFire', false];
      default: return ['sword1', false];
    }
  }
  private takeHorse(a: Adv): boolean {
    if (a.horse) return true;
    const g = this.game;
    if (!g.human?.makeHorse) return false;
    const inUse = this.list.filter((o) => o.horse).length;
    if (inUse >= 2) return false;
    let h = this.horses.pop();
    if (!h) { try { h = g.human.makeHorse() as HorseRig; } catch { return false; } }
    this.group.add(h.root);
    h.root.visible = true;
    a.horse = h;
    if (a.rig) { h.saddle.add(a.rig.root); a.rig.root.position.set(0, 0, 0); a.rig.root.rotation.set(0, 0, 0); }
    return true;
  }
  private caster: Adv | null = null;
  private boards: HoverboardRig[] = [];
  private takeBoard(a: Adv): boolean {
    const g = this.game;
    if (!a.board) {
      if (!g.human?.makeHoverboard) return false;
      if (this.list.filter((o) => o.board).length >= 2) return false;
      let b = this.boards.pop();
      if (!b) { try { b = g.human.makeHoverboard() as HoverboardRig; } catch { return false; } }
      b.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false; });
      b.root.visible = true;
      a.board = b;
    }
    // the board goes under the rider's feet once there is a body to stand on it
    if (a.rig && a.board.root.parent !== a.rig.root) { a.rig.root.add(a.board.root); a.board.root.position.set(0, 0, 0); a.board.root.rotation.set(0, 0, 0); }
    return true;
  }
  private dropHorse(a: Adv) {
    if (a.board) { a.board.root.removeFromParent(); this.boards.push(a.board); a.board = null; }
    const h = a.horse;
    if (!h) return;
    if (a.rig && a.rig.root.parent === h.saddle) { this.group.add(a.rig.root); }
    h.root.visible = false; h.root.removeFromParent();
    this.horses.push(h);
    a.horse = null;
  }

  // ------------------------------------------------------------------ per frame
  update(_dt: number, rdt: number) {
    const g = this.game, dt = Math.min(0.1, _dt), pl = g.player.pos;
    this.time += dt;
    const inside = !!g.interior;
    this.group.visible = !inside && !this.hidden;
    // ---- the simulation, for everyone
    for (const a of this.list) {
      this.sim(a, dt);
      a.dist = Math.hypot(a.x - pl.x, a.z - pl.z);
    }
    if (inside || this.hidden) { for (const a of this.list) this.show(a, -1); return; }
    // ---- who gets a body: the nearest few
    if (this.buildQ.length && hasModel('adv')) { const a = this.buildQ.shift()!; if (!a.rig) this.build(a); }
    const theft = g.hooks.storyScene?.() === 'theft';
    const order = this.list.filter((a) => a.dist < SHOW && !this.hiddenByPlace(a) &&
      !(theft && inCourierShot(a.x, a.z))).sort((p, q) => p.dist - q.dist);
    let models = 0, full = 0;
    const want = new Map<Adv, -1 | 0 | 2>();
    for (const a of order) {
      if (models >= MODEL_MAX || (a.dist > FAR_CAP && models >= FAR_MAX)) break;
      if (!a.rig) { if (!this.buildQ.includes(a)) this.buildQ.push(a); continue; }
      // riders are drawn whole or not at all; a stand-in cannot sit a horse
      const close = a.dist < (a.lod === 0 ? FULL_OUT : FULL_IN);
      if (a.mounted) { if ((close || a.dist < 60) && full < FULL_MAX && (a.def.rides === 'board' ? this.takeBoard(a) : this.takeHorse(a))) { want.set(a, 0); full++; models++; } continue; }
      if (close && full < FULL_MAX) { want.set(a, 0); full++; } else want.set(a, 2);
      models++;
    }
    for (const a of this.list) this.show(a, want.get(a) ?? -1);
    // only the nearest whole body throws a sun shadow; the others stand on their contact shadows
    let caster: Adv | null = null;
    for (const a of order) if (want.get(a) === 0 && a.dist < (a === this.caster ? 10 : 9)) { caster = a; break; }
    if (caster !== this.caster) { this.caster?.rig?.setShadow?.(false); caster?.rig?.setShadow?.(true); this.caster = caster; }
    // Only that one gets the near form when close enough to read its buckles.
    for (const a of order) a.rig?.setDetail?.(a === caster && a.dist < (a.detail ? NEAR_OUT : NEAR_IN) ? (a.detail = true) : (a.detail = false));
    // ---- the fights worth drawing
    const fights = order.filter(a => a.foe && a.lod >= 0 && a.dist < FOE_SHOW && a.act === 'hunt' &&
      (a.foe.st !== 'dead' || a.foe.t <= 1.4)).slice(0, FOE_MAX);
    for (const a of this.list) if (a.foe?.rig && !fights.includes(a)) this.releaseFoe(a.foe);
    for (const a of fights) this.takeFoeRig(a.foe!);
    this.watchCourier(order);
    this.greet(order);
    // ---- animate what is drawn
    for (const a of this.list) {
      if (a.lod === 0 && a.rig) this.animate(a, dt);
      else if (a.lod === 2) this.drawProxy(a);
      if (a.foe?.rig) this.drawFoe(a.foe, dt);
    }
    void rdt;
  }
  /** Keep the conversation frame, fights and closed gates clear. */
  private hiddenByPlace(a: Adv) {
    // A passer-by can cross the road during a conversation, including
    // between the close-up lens and the speaker. Clear just that space.
    const g = this.game, speaker = g.npcs?.speaker;
    if (g.cameraRig.cine && !speaker && inTown(a.x, a.z)) return true;
    if (speaker) {
      const cam = g.camera.position, dx = speaker.x - cam.x, dz = speaker.z - cam.z;
      const k = clamp(((a.x - cam.x) * dx + (a.z - cam.z) * dz) / (dx * dx + dz * dz || 1), 0, 1.65);
      if (Math.hypot(cam.x + k * dx - a.x, cam.z + k * dz - a.z) < 1.65) return true;
    }
    // The only opening in the blast wall is the arch. Leave some
    // parallax for the follow camera so a walker never blinks on its lip.
    const pl = g.player.pos;
    if ((a.x < 3 && pl.x > 12 || pl.x < 3 && a.x > 12) &&
      Math.abs(pl.z + (a.z - pl.z) * (7 - pl.x) / (a.x - pl.x)) > 8) return true;
    // Clear the hero's duel of private fights. Keep a margin on both
    // combatants so the enemy's wind-up and the space to dodge stay legible.
    if (g.combat.inCombat || g.combat.aiming) {
      const t = g.combat.target?.pos;
      if (a.dist < 10 || t && Math.hypot(a.x - t.x, a.z - t.z) < 8) return true;
      if (a.foe && Math.hypot(a.foe.x - g.player.pos.x, a.foe.z - g.player.pos.z) < 12) return true;
    }
    if (speaker && Math.hypot(a.x - speaker.x, a.z - speaker.z) < 2.65) return true;
    const east = this.game.east as { gState?: string; gateUnlocked?: (d: unknown) => boolean } | null;
    const gs = east?.gState;
    if (gs && gs !== 'idle' && Math.abs(a.x - GAUNTLET.x) < 70 && Math.abs(a.z - GAUNTLET.z) < 40) return true;
    // a band gate the player has not opened yet is shut for them: the others pass it out of sight (phased)
    if (a.act === 'move') for (const gt of BAND_GATES) if (Math.abs(a.x - gt.x) < 9 && Math.abs(a.z - gt.z) < 9 && !(this.game.state.flag('gate_' + gt.id) || east?.gateUnlocked?.(gt))) return true;
    return false;
  }
  private show(a: Adv, lod: -1 | 0 | 2) {
    if (a.lod === lod) return;
    if (a.lod === 0 && lod !== 0) this.dropHorse(a);
    a.lod = lod;
    if (a.rig) a.rig.root.visible = lod === 0;
    if (a.proxy) a.proxy.visible = lod === 2;
    if (lod === 0 && a.rig) {
      if (a.mounted) { if (a.def.rides === 'board') this.takeBoard(a); else this.takeHorse(a); }
      // settle into the current pose before the first frame it is seen
      if (a.rig.anim && a.act === 'move') a.rig.anim.phase = a.gait;
      this.animate(a, 0.05); this.animate(a, 0.05);
      // only the nearest throws a shadow
    }
    if (lod === -1 && a.foe?.rig) this.releaseFoe(a.foe);
  }

  // The mite's position is authoritative. No target, no pantomime.
  // LastShift attaches it directly to the scene once delivery begins.
  private watchCourier(order: Adv[]) {
    const g = this.game;
    if (this.witness) {
      const age = this.time - this.spottedAt;
      // The delivery film can start a frame after the mite appears.
      // If it cut off the turn, let the witness try again afterwards.
      if (g.cameraRig.cine || !this.courier?.visible || age > 4 || this.witness.act2 || g.state.flag('shift_trail')) {
        if (age < .8 && (g.cameraRig.cine || !this.courier?.visible)) this.spottedAt = -Infinity;
        this.witness.doing = this.witness.goal!.label;
        this.witness = null;
      }
      return;
    }
    if (this.spottedAt !== -Infinity || this.time < this.courierCheck || g.cameraRig.cine || g.npcs?.speaker ||
        g.state.d.quests.q_welcome?.state !== 'active' || g.state.flag('shift_trail')) return;
    this.courierCheck = this.time + .35;
    this.courier ??= g.scene.children.find(o => o.name === 'relief-mite');
    if (!this.courier?.visible) return;
    const pos = this.courier.position;
    for (const a of order) {
      if (a.dist > 12) break;
      if (a.lod !== 0 || a.act2 || a.acknowledgement || a.goal!.dur - a.t < 4 ||
        (a.act !== 'talk' && a.act !== 'shop' && a.act !== 'idle') || !inTown(a.x, a.z) ||
        Math.hypot(a.x - pos.x, a.z - pos.z) > 14) continue;
      _v.set(a.x, a.y + 1.5, a.z);
      _v2.set(pos.x, pos.y + .85, pos.z).sub(_v);
      const distance = _v2.length();
      if (g.physics.raycast(_v, _v2.normalize(), distance, RAY_WORLD)) continue;
      this.spottedAt = this.time;
      this.witness = a;
      break;
    }
  }

  private recognize(a: Adv, news: News) {
    a.acknowledgement = news;
    a.attentionT = 0;
    a.greeted = true;
    this.nextGreeting = this.time + 14;
  }
  private greet(order: Adv[]) {
    const g = this.game;
    if (this.witness || !this.news || this.time < this.nextGreeting || g.npcs?.speaker || g.panels?.isOpen || g.player.dead ||
      g.cameraRig.cine || g.combat.inCombat || g.combat.aiming || !g.player.controllable) return;
    const pl = g.player.pos;
    for (const a of order) {
      if (a.dist > 6) break;
      if (a.greeted || a.lod !== 0 || a.act2 || a.mounted || a.act === 'move' || a.act === 'sit' ||
        a.act === 'hunt' || a.act === 'crate' || !inTown(a.x, a.z) || a.goal!.dur - a.t < 3) continue;
      // No saluting through stone or from the wrong side of a shop.
      _v.set(a.x, a.y + 1.5, a.z);
      _v2.set(pl.x, pl.y + 1.5, pl.z).sub(_v);
      if (g.physics.raycast(_v, _v2.normalize(), a.dist, RAY_WORLD)) {
        this.nextGreeting = this.time + .35;
        continue;
      }
      this.recognize(a, this.news);
      this.news = null;
      break;
    }
  }

  private sim(a: Adv, dt: number) {
    const g = this.game;
    // Give the two beginners their opening exchange in playable time.
    // The arrival and first delivery films together can last most of it.
    const offstage = a.act === 'talk' && a.stop === 1 && g.cameraRig.cine &&
      (!g.npcs?.speaker || g.npcs.speaker.id === 'quest1') && !g.state.flag('shift_trail');
    if (!offstage) a.t += dt;
    if (a.dist > 14) a.greeted = false;
    if (a.acknowledgement) {
      a.attentionT += dt;
      if (a.attentionT > 9 || a.dist > 15) {
        a.acknowledgement = null;
        a.doing = a.goal!.label;
      }
    }
    if (a.act2) { a.act2T += dt / Math.max(0.1, a.act2Dur); if (a.act2T >= 1) a.act2 = null; }
    // ---- moving along the route
    if (a.act === 'move') {
      if (a.ri >= a.route.length) { this.arrive(a); return; }
      const [tx, tz] = a.route[a.ri];
      const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
      const town = inTown(a.x, a.z, 2);
      if (a.mounted && a.x < 18) { a.mounted = false; this.dropHorse(a); }
      const cruise = a.mounted ? RIDE : town ? WALK * (1 + (a.n % 5 - 2) * .046) : RUN;
      const last = a.ri === a.route.length - 1;
      const ease = last ? Math.min(1, Math.sqrt(d / (town ? 1.15 : 4))) : 1;
      const heading = Math.atan2(dx, dz);
      const turn = Math.abs(angleDiff(a.yaw, heading));
      const steer = d > .05 ? this.giveWay(a, dx / d, dz / d, d) : 0;
      a.yaw = dampAngle(a.yaw, heading + steer, a.mounted ? 4 : 8, dt);
      a.speed = damp(a.speed, cruise * ease * (1 - .72 * smooth(.8, 2.7, turn)), last || turn > 1 ? 8 : 4, dt);
      const step = Math.min(a.speed * dt, d);
      if (d <= step + .008) { a.x = tx; a.z = tz; a.ri++; }
      else {
        a.x += Math.sin(heading + steer) * step;
        a.z += Math.cos(heading + steer) * step;
      }
      a.gait = (a.gait + step / (town ? 1.45 : 2.6)) % 1;
      // a moving crate target: keep heading for where it really lands
      if (a.goal?.act === 'crate' && this.events?.ev && a.ri === a.route.length - 1) {
        const ev = this.events.ev, point = a.route[a.ri];
        point[0] = a.goal.x = clamp(a.goal.x, ev.x - 8, ev.x + 8);
        point[1] = a.goal.z = clamp(a.goal.z, ev.z - 8, ev.z + 8);
      }
      this.ground(a, dt);
      return;
    }
    a.speed = damp(a.speed, 0, 6, dt);
    const goal = a.goal!;
    if (goal.covered && g.env.weather !== 'storm' && g.env.weather !== 'rain' && goal.label.startsWith('waiting out')) {
      goal.label = 'checking the sky for a second opinion';
      goal.dur = Math.min(goal.dur, a.t + 4 + a.n % 6);
      a.doing = goal.label;
    }
    // ---- at the goal
    if (a.act === 'hunt') this.hunt(a, dt);
    else if (a.act === 'crate') this.crate(a, dt);
    else {
      const b = paired(a);
      let yaw = b ? faceLesson(a, b, g.state) : goal.yaw;
      if (this.witness === a) {
        const pos = this.courier!.position;
        yaw = Math.atan2(pos.x - a.x, pos.z - a.z);
        a.doing = 'trying to work out who signed for the mite';
      }
      if (a.acknowledgement) a.doing = a.acknowledgement.label;
      if (a.act !== 'sit' && (a.act2 === 'wave' || a.acknowledgement && a.attentionT < 2.45)) {
        yaw = Math.atan2(g.player.pos.x - a.x, g.player.pos.z - a.z);
      }
      if (yaw !== null) a.yaw = dampAngle(a.yaw, yaw, 4.5, dt);
    }
    // a rain shower turns to a storm: the ones in the open head in
    if ((a.act === 'hunt' || a.act === 'idle' || a.act === 'talk') && g.env.weather === 'storm' &&
      !a.def.night && a.t > 8 && !goal.covered && this.random.chance(dt * .05)) {
      if (TOWN_SPOTS.some(s => s.covered && this.available(s, a))) { this.decide(a); return; }
    }
    if (a.t >= goal.dur) {
      // a hunt ends on a kill, not mid-swing
      if (a.act === 'hunt' && a.foe && a.t < goal.dur + 20 &&
        (a.foe.st !== 'dead' || a.foe.t < 3.8)) return;
      if (a.act === 'crate') this.crateTake.delete(a);
      this.decide(a);
    }
  }
  /** Look ahead by roughly one stride. Slide round somebody's shoulder
   * without moving Rook, pushing the resident, or changing the route. */
  private giveWay(a: Adv, ux: number, uz: number, d: number) {
    if (d < .25) return 0;
    const radius = a.mounted ? 1.85 : 1.5;
    let steer = 0, nearest = radius * 2;
    const avoid = (x: number, z: number) => {
      const dx = x - a.x, dz = z - a.z;
      if (Math.abs(dx) > 4 || Math.abs(dz) > 4) return;
      const ahead = dx * ux + dz * uz, side = dx * uz - dz * ux;
      if (ahead <= 0 || ahead > nearest || ahead > d + .2 || Math.abs(side) >= radius) return;
      nearest = ahead;
      steer = (side > .03 ? -1 : 1) * smooth(radius, .2, Math.abs(side)) * smooth(2 * radius, .6, ahead) * 1.26;
    };
    for (const b of this.list) if (a !== b) avoid(b.x, b.z);
    if (a.dist < 48) {
      const pl = this.game.player.pos;
      avoid(pl.x, pl.z);
      for (const n of this.game.npcs?.list ?? []) if (!n.hidden) avoid(n.x, n.z);
    }
    return steer * smooth(.25, .85, d);
  }
  private arrive(a: Adv) {
    const goal = a.goal!;
    if (a.mounted) { a.mounted = false; a.hPose.rear = a.board ? 0 : 0.4; if (a.lod === 0) this.dropHorse(a); }
    a.act = goal.act; a.t = 0; a.speed = 0;
    a.doing = goal.label;
    if (goal.act === 'hunt') this.newFoe(a);
    if (goal.act === 'crate') { const ev = this.events?.ev; if (!ev || ev.phase === 'opened' || ev.phase === 'expired') { this.crateTake.delete(a); this.decide(a); return; } this.onSay?.('crate_here', a); }

  }
  private ground(a: Adv, dt: number) {
    const g = this.game, h = g.terrain.h(a.x, a.z);
    // paving, steps and floors in town sit above the terrain: probe now and then when someone could see
    if (inTown(a.x, a.z, 4) && a.dist < 70) {
      a.rayT -= dt;
      if (a.rayT <= 0) {
        a.rayT = 0.35;
        const hit = g.physics.raycast(_v.set(a.x, Math.max(a.y, h) + 1.3, a.z), DOWN, 2.8, RAY_WORLD);
        a.groundY = hit ? Math.max(h, Math.max(a.y, h) + 1.3 - hit.dist) : h;
      }
    } else a.groundY = h;
    a.y = damp(a.y, a.groundY, 14, dt);
  }
  private hunt(a: Adv, dt: number) {
    const f = a.foe;
    if (!f) { if (a.t > 1) this.newFoe(a); return; }
    f.t += dt;
    a.backing = false;
    if (f.st === 'spawn' && f.t > .9) { f.st = 'fight'; f.t = 0; a.swingT = 0; }
    else if (f.st === 'dead') {
      // Small private victories. No drops, inventory claims or public
      // callouts. Keep a moment for the impact before walking back.
      if (f.t <= dt) {
        a.doing = a.def.id === 'hollis' ? 'checking both boots for teeth' :
          a.def.id === 'pip' ? 'counting fingers. Still ten.' :
          a.def.voice === 'new' ? 'practising a victory salute' : 'checking for a second ' + ENEMIES[f.kind].name;
      }
      if (f.t > 1.4 && f.rig) { this.releaseFoe(f); }
      // Reset the bout on its original mark instead of kiting the
      // private robot all the way onto a public trail.
      const goal = a.goal!, dx = goal.x - a.x, dz = goal.z - a.z, d = Math.hypot(dx, dz);
      if (f.t > 1.8 && d > 0) {
        const step = Math.min(d, WALK * dt);
        a.yaw = dampAngle(a.yaw, Math.atan2(dx, dz), 7, dt);
        if (d <= step) { a.x = goal.x; a.z = goal.z; }
        else { a.x += step * dx / d; a.z += step * dz / d; }
        a.speed = WALK;
        this.ground(a, dt);
      }
      if (f.t > 5 + (a.n % 4) * .6) { this.releaseFoe(f); a.foe = null; this.newFoe(a); }
      return;
    }
    // close in (melee) or keep range (ranged), face it, swing on a rhythm
    const ranged = a.kind === 'bow' || a.kind === 'crossbow' || a.kind === 'rifle';
    // Use a consistent striking distance, even if the opponent is
    // between LODs. Changing the camera mustn't change the bout.
    const dx = f.x - a.x, dz = f.z - a.z, d = Math.hypot(dx, dz), keep = ranged ? 8 : 2.3;
    if (d > keep + 0.5) { const s = Math.min(d - keep, (ranged ? 2.5 : 3.5) * dt); a.x += (dx / d) * s; a.z += (dz / d) * s; a.speed = ranged ? 2.5 : 3.5; }
    else if (ranged && d > .01 && d < keep - 1.5 && Math.hypot(a.x - a.goal!.x, a.z - a.goal!.z) < 3) {
      a.x -= dx / d * 2 * dt; a.z -= dz / d * 2 * dt;
      a.speed = 2; a.backing = true;
    }
    a.yaw = dampAngle(a.yaw, Math.atan2(dx, dz), 8, dt);
    this.ground(a, dt);
    // the robot walks up to melee and has a go now and then
    f.yaw = dampAngle(f.yaw, Math.atan2(-dx, -dz), 5, dt);
    const reach = 1.8;
    if (d > reach && f.st === 'fight') { const s = Math.min(d - reach, 2.2 * dt); f.x -= (dx / d) * s; f.z -= (dz / d) * s; f.y = this.game.terrain.h(f.x, f.z); f.pose.speed = 2.2; }
    else f.pose.speed = 0;
    f.atkT -= dt;
    if (f.atkT <= 0 && d <= reach + 0.3) { f.atkT = this.random.range(1.8, 3.2); f.atk = 0.001; }
    if (f.atk > 0) { f.atk += dt / 0.9; if (f.atk > 0.5 && f.atk - dt / 0.9 <= 0.5 && this.random.next() < 0.5) { a.act2 = 'hit'; a.act2T = 0; a.act2Dur = 0.4; } if (f.atk >= 1) f.atk = 0; }
    if (f.st === 'fight' && d < keep + .65) this.swing(a, dt, ranged);
    else a.swingT = 0;
  }
  /** At the drop: fight a guard if there is one, else stand watch facing the crate. */
  private crate(a: Adv, dt: number) {
    const ev = this.events?.ev;
    const p = this.game.player.pos;
    if (!ev || ev.phase === 'opened' || ev.phase === 'expired') {
      a.target = null;
      if (a.acknowledgement) {
        a.doing = a.acknowledgement.label;
        a.yaw = dampAngle(a.yaw, Math.atan2(p.x - a.x, p.z - a.z), 4, dt);
      }
      // crateDone staggered their departures. Keep those timings.
      return;
    }
    // Hold a separate flank. Only strike a guard passing within actual
    // reach, never chase it across Rook's duel or across the opening.
    const ranged = a.kind === 'bow' || a.kind === 'crossbow' || a.kind === 'rifle';
    const guard = ev.guards.find(m => m.alive && m !== this.game.combat.target &&
      Math.hypot(m.pos.x - p.x, m.pos.z - p.z) > 5 &&
      Math.hypot(m.pos.x - a.x, m.pos.z - a.z) < (ranged ? 11 : 1.9 + m.radius) &&
      !this.list.some(b => b !== a && b.target === m));
    if (a.target !== guard) a.swingT = 0;
    a.target = guard ?? null;
    const at = guard?.pos ?? ev;
    const yaw = Math.atan2(at.x - a.x, at.z - a.z);
    a.yaw = dampAngle(a.yaw, yaw, 6, dt);
    if (guard && Math.abs(angleDiff(yaw, a.yaw)) < .4) this.swing(a, dt, ranged);
    a.doing = guard ? 'covering the flank' : ev.phase === 'inbound' ? 'tracking the fall' :
      ev.trapArmed ? 'keeping clear of the fuse' : 'keeping the approach clear';
    this.ground(a, dt);
  }
  private swing(a: Adv, dt: number, ranged: boolean) {
    const rate = a.kind === 'sword' ? 0.62 : a.kind === 'spear' ? 0.75 : a.kind === 'bow' ? 1.3 : a.kind === 'crossbow' ? 1.05 : 1.9;
    const contact = a.kind === 'bow' ? .72 : a.kind === 'rifle' ? .63 : a.kind === 'crossbow' ? .1 : .4;
    const before = a.swingT;
    a.swingT += dt / rate;
    if (before < contact && a.swingT >= contact && !(a.kind === 'crossbow' && a.combo === 2)) this.strike(a);
    if (a.swingT >= 1) {
      a.swingT -= 1;
      a.combo = (a.combo + 1) % 3;
      // a melee combo rests between strings
      if (!ranged && a.combo === 0) a.swingT = -0.6;
    }
  }
  wave(a: Adv, delay = 0) {
    if (a.act === 'hunt' || a.target || a.mounted || a.act2 === 'wave') return;
    a.act2 = 'wave'; a.act2T = -delay / 1.6; a.act2Dur = 1.6;
  }
  /** Only the nearest available person answers a general wave. */
  answerWave(r = 26): Adv[] {
    const who = this.list.filter(a => a.dist < r && a.lod === 0 && a.act !== 'hunt' && !a.target &&
      !a.mounted && a.act2 !== 'wave').sort((a, b) => a.dist - b.dist)[0];
    if (!who) return [];
    this.wave(who, .25 + .08 * (who.n % 4));
    return [who];
  }

  // ------------------------------------------------------------------ drawing
  private animate(a: Adv, dt: number) {
    const rig = a.rig!, p = a.pose;
    p.time += dt;
    p.weapon = a.kind;
    const fighting = (a.act === 'hunt' && a.foe?.rig && a.foe.st === 'fight') || (a.act === 'crate' && !!a.target);
    p.drawn = fighting;
    p.locomotion = a.mounted ? (a.board ? 'board' : 'ride') : a.act === 'sit' ? 'sit' : 'ground';
    p.speed = a.act === 'move' || a.speed > 0.4 ? a.speed : 0; p.moveZ = p.speed > 0.2 ? (a.backing ? -1 : 1) : 0; p.moveX = 0;
    p.action = null; p.actionT = 0; p.lookYaw = 0; p.lookPitch = 0;
    p.gesture = p.talkK = p.speak = p.nod = p.focusDistance = undefined;
    p.settleT = a.act === 'move' || a.act === 'sit' ? undefined : a.t;
    const b = paired(a);
    const greeting = a.acknowledgement && a.attentionT < 2.45;
    if (a.act2 && a.act2T >= 0 && (a.act2 !== 'hit' || fighting)) { p.action = a.act2; p.actionT = clamp(a.act2T, 0, 1); }
    else if (fighting && a.swingT >= 0) {
      const [act] = this.attackOf(a, a.combo);
      if (a.kind === 'bow') { p.action = a.swingT < 0.72 ? 'bowDraw' : 'bowRelease'; p.actionT = a.swingT < 0.72 ? a.swingT / 0.72 : (a.swingT - 0.72) / 0.28; }
      else if (a.kind === 'rifle') { p.action = a.swingT < 0.6 ? 'rifleAim' : 'rifleFire'; p.actionT = a.swingT < 0.6 ? 1 : (a.swingT - 0.6) / 0.4; }
      else { p.action = act; p.actionT = a.swingT; }
    } else if (greeting) {
      const action = a.acknowledgement!.gesture;
      const t = clamp((a.attentionT - .42) / 1.6, 0, 1);
      if (action === 'nod') { p.action = 'talk'; p.talkK = 0; p.speak = 0; p.nod = clamp(t * 1.65, 0, 1); }
      else { p.action = action; p.actionT = t; }
    } else if (a.foe?.st === 'dead') {
      const t = a.foe.t;
      if (t > .26 && t < 1.75 && a.def.voice === 'new' && a.def.id !== 'pip' && a.def.id !== 'hollis') {
        p.action = 'cheer'; p.actionT = (t - .26) / 1.49;
      } else {
        p.lookPitch = (a.def.voice === 'new' ? -.6 : -.24) * smooth(0, .45, t) * smooth(1.75, 1, t);
        p.lookYaw = t > 3.8 ? Math.sin((t - 3.8) * 3) * .48 : 0;
      }
    } else if (this.witness === a) {
      const t = this.time - this.spottedAt;
      if (t > .5 && t < 3.1) { p.action = 'point'; p.actionT = (t - .5) / 2.6; }
      p.lookPitch = -.12;
    } else if (b && (b === this.witness || b.act2 === 'wave' || b.acknowledgement && b.attentionT < 2.45)) {
      // Give the other person room to answer. Follow their gesture
      // with the eyes without doubling the wave or talking at their back.
      p.lookYaw = clamp(angleDiff(a.yaw, b.yaw), -.6, .6);
      p.lookPitch = .07;
    } else if (b) conversation(a, b, p, this.game.state);
    else if (a.act === 'shop') {
      // Read down the board, trace a line, look back up. No talking to timber.
      const t = (a.t + a.n * .8) % 11;
      p.lookPitch = .23 - .47 * smooth(0, 6, t) + .47 * smooth(7, 11, t);
      p.lookYaw = .19 * Math.sin(t * 2.7);
      if (t >= 3.7 && t < 5.6) { p.action = 'point'; p.actionT = (t - 3.7) / 1.9; }
    } else if (a.act === 'idle' || a.act === 'sit' || a.act === 'talk') {
      const t = (a.t + a.n * 1.37) % 14;
      const scanning = smooth(1, 2, t) * smooth(7, 5, t);
      p.lookYaw = .42 * Math.sin(t * 1.1) * scanning;
      p.lookPitch = (a.act === 'sit' ? -.32 : .37) * scanning;
    } else if (a.act === 'crate' && this.events?.ev?.phase === 'inbound') {
      p.lookPitch = .65 * smooth(0, 3, this.events.ev.eta);
    }
    // A glance belongs to the person answering.
    const pl = this.game.player.pos, dx = pl.x - a.x, dz = pl.z - a.z, d = Math.hypot(dx, dz);
    if ((greeting || a.act2 === 'wave' || this.witness !== a && !b && d < 3.8 && a.act !== 'shop' && a.act !== 'hunt') && !fighting) {
      const rel = angleDiff(a.yaw, Math.atan2(dx, dz));
      if (Math.abs(rel) < 1.9) {
        p.lookYaw = clamp(rel, -1, 1);
        p.lookPitch = clamp((pl.y + 1.55 - a.y - (a.act === 'sit' ? 1.05 : 1.6)) / Math.max(1, d), -.4, .4);
        p.focusDistance = d;
      }
    }
    if (Math.abs(p.lookYaw) < 0.002) p.lookYaw = 0.002;
    if (a.horse) {
      const h = a.horse, hp = a.hPose;
      hp.time += dt; hp.speed = a.speed; hp.grounded = true; hp.vy = 0; hp.turn = 0; hp.rear = Math.max(0, hp.rear - dt);
      h.root.position.set(a.x, a.y, a.z); h.root.rotation.y = a.yaw;
      h.update(dt, hp);
    } else {
      // a board rides a hand above the ground and banks into its turns
      const lift = a.board ? 0.34 + 0.04 * Math.sin(p.time * 2.3 + a.n) : 0;
      const back = a.act === 'sit' ? a.goal!.seat ?? 0 : 0;
      rig.root.position.set(a.x - back * Math.sin(a.yaw), a.y + lift, a.z - back * Math.cos(a.yaw)); rig.root.rotation.y = a.yaw;
      if (a.board) { a.board.update(dt, clamp(a.speed / RIDE, 0, 1)); p.lean = clamp(angleDiff(a.yaw, a.route[a.ri] ? Math.atan2(a.route[a.ri][0] - a.x, a.route[a.ri][1] - a.z) : a.yaw) * 1.5, -1, 1); }
      else p.lean = 0;
    }
    rig.update(dt, p);
    if (a.rig?.anim && a.act === 'move') a.gait = a.rig.anim.phase;
  }
  private drawProxy(a: Adv) {
    const px = a.proxy, F = a.frames;
    if (!px || !F) return;
    let geo = F.idle;
    const fighting = (a.act === 'hunt' && a.foe?.rig && a.foe.st === 'fight') || (a.act === 'crate' && !!a.target);
    if (a.act === 'move' && a.speed > 0.3) { const fr = inTown(a.x, a.z, 2) ? F.walk : F.run; geo = fr[Math.floor(a.gait * fr.length) % fr.length]; }
    else if (a.act === 'sit') geo = F.sit;
    else if (fighting && a.swingT >= 0) geo = F.fight[Math.floor(a.swingT * F.fight.length) % F.fight.length];
    if (px.geometry !== geo) px.geometry = geo;
    const back = a.act === 'sit' ? a.goal!.seat ?? 0 : 0;
    px.position.set(a.x - back * Math.sin(a.yaw), a.y, a.z - back * Math.cos(a.yaw)); px.rotation.y = a.yaw;
  }
  private drawFoe(f: Foe, dt: number) {
    const rig = f.rig!, p = f.pose;
    p.time += dt;
    if (f.st === 'spawn') { p.action = 'spawn'; p.t = clamp(f.t / 0.9, 0, 1); }
    else if (f.st === 'dead') { p.action = 'death'; p.t = clamp(f.t / 1.2, 0, 1); }
    else if (f.atk > 0) { p.action = 'attack'; p.t = f.atk; }
    else if (f.hitT > 0) { f.hitT -= dt; p.action = 'stagger'; p.t = 1 - f.hitT / 0.18; }
    else p.action = p.speed > 0.2 ? 'move' : 'idle';
    p.damage = 1 - Math.max(0, f.hp);
    for (const m of rig.materials) m.flash.value.w = Math.max(0, m.flash.value.w - dt * 5);
    rig.root.position.set(f.x, f.y, f.z); rig.root.rotation.y = f.yaw;
    rig.update(dt, p);
    // their robots cast no shadow (a rig may switch its own back on when it is rebuilt)
    if (!f.noShadow) { rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false; }); f.noShadow = true; }
  }

  private plates() {
    const g = this.game, hud = g.hud;
    if (g.interior || this.hidden || g.cameraRig.cine || g.npcs?.speaker || g.combat.inCombat || g.combat.aiming || g.hud.inFight) return;
    for (const a of this.list) {
      if (a.lod < 0 || a.dist > PLATE) continue;
      if (inTown(a.x, a.z)) {
        if (a.dist > (g.input.isTouch ? 6 : 9)) continue;
        if (g.state.d.quests.q_welcome?.state === 'active' && !g.state.flag('shift_trail')) continue;
      }
      const top = a.mounted ? (a.board ? 2.45 : 2.75) : a.act === 'sit' ? 1.55 : 2.08 * (a.def.look.height ?? 1);
      _v.set(a.x, a.y + top, a.z);
      // name and level as far as they can be told apart; the title (or the guild) once they are close
      hud.plate('adv' + a.n, _v, { name: a.def.name, level: a.def.level, title: a.dist < TITLE && !inTown(a.x, a.z) ? (a.def.guild ? `&lt;${a.def.guild}&gt;` : a.def.title) : undefined, cls: 'npc lz-adv', scale: a.dist < TITLE ? 0.92 : 0.8 });
      const f = a.foe;
      if (f?.rig && f.st !== 'gone' && a.dist < 26) {
        _v.set(f.x, f.y + f.rig.height + 0.35, f.z);
        if (f.st !== 'dead') hud.plate('advf' + a.n, _v, { name: f.name, level: f.level, hp: Math.max(0, f.hp), title: a.dist < 16 ? `${a.first}'s fight` : undefined, cls: 'lz-tag', scale: 0.85 });
      }
    }
  }

  // ------------------------------------------------------------------ for chat and the inspect card
  /** The one under a screen point (tap to inspect), or null. */
  pickAt(sx: number, sy: number): Adv | null {
    const g = this.game, out = { x: 0, y: 0, d: 0 };
    let best: Adv | null = null, bd = g.input.isTouch ? 28 : 18;
    for (const a of this.list) {
      if (a.lod < 0 || a.dist > 40) continue;
      for (const hgt of [0.9, 1.5, 2.1]) {
        if (!g.hud.project(_v.set(a.x, a.y + hgt, a.z), out)) continue;
        const d = Math.hypot(out.x - sx, out.y - sy);
        if (d < bd) { bd = d; best = a; }
      }
    }
    return best;
  }
  /** Somebody who could plausibly say something about a band right now. */
  inBand(id: number): Adv[] { return this.list.filter((a) => a.band === id && (a.act === 'hunt' || a.act === 'move' || a.act === 'crate')); }
  near(x: number, z: number, r: number): Adv[] { return this.list.filter((a) => Math.hypot(a.x - x, a.z - z) < r); }
  bandName(id: number): string { return BANDS.find((b: Band) => b.id === id)?.name ?? 'Brasswick'; }
  where(a: Adv): string {
    if (inTown(a.x, a.z, 3)) return 'Brasswick';
    const b = bandAt(a.x, a.z);
    return b ? b.name : a.x < 9 ? 'the west yard' : 'the roads';
  }
}
void UP;
