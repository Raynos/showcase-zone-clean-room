import { inCourierShot } from './courier';
import { cullBakedPose } from '../gfx/baked-cull';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAY_WORLD } from '../core/physics';
import { angleDiff, clamp, damp, dampAngle } from '../core/util';
import { NPC_NAMES } from '../data/quests';
import { beginRecital, type RecitalPose } from '../entities/humanoid/recital';
import type { HumanAction, HumanLook, HumanPose, HumanoidRig } from '../entities/humanoid/types';
import type { Game, System } from '../game';
import { Geo } from '../gfx/geo';
import { FLASHL, worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import { speech } from '../ui/speech';
import { ARRIVAL, inTown, PAL } from '../world/layout';
import type { NpcSpot, TownInfo } from '../world/town';
import { attachHandProp, TownLife } from '../world/townlife';
import { DropWatch, followMotion, gather, makeWork, type Guest, type Work } from './npcs/routines';
import { EXTRA_WALKERS, FOLK, streetTalk, type FolkDef } from './npcs/cast';

/** People with a plate and a quest mark; field outposts add their givers (world/outposts.ts) before the cast is built. */
export const KEY_IDS = ['quest1', 'quest2', 'quest3', 'tinker', 'weapons', 'stable'];
const SHOW_DIST = 70, NEAR_DIST = 14, PROXY_OUT = 21, PROXY_IN = 18, SHADOW_OUT = 10, SHADOW_IN = 8, FAR_SHADOW = 46;
/** Lets a baked figure cast the shadow for a live rig without drawing anything itself. */
const SHADOW_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const _m = new THREE.Matrix4(), _mi = new THREE.Matrix4();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);

const WALK_FRAMES = 8, LOOP_FRAMES = 6, SNAP_ATTRS = ['position', 'normal', 'color', 'uv', 'aLayer', 'aEmit'];

type Mode = 'post' | 'walk' | 'pause' | 'chat' | 'dialog';
interface Path { pts: Array<[number, number]>; cum: number[]; len: number }
export interface Npc {
  job: Work | null; guest: Guest | null; watching: boolean;
  id: string; name: string; title: string; key: boolean; folk: FolkDef | null;
  idle: NpcSpot['idle']; look: HumanLook;
  x: number; y: number; z: number; yaw: number; baseYaw: number; grounded: boolean;
  rig: HumanoidRig | null; meshes: THREE.Mesh[]; pose: RecitalPose;
  /** far LOD: the whole figure baked into one mesh, a few frames of it for anyone who moves */
  /** what they hold, drawn beside the far stand-in: its place in root space for the idle pose and each baked frame */
  farProp: THREE.Mesh | null; propIdle: THREE.Matrix4 | null; propFrames: THREE.Matrix4[];
  proxy: THREE.Mesh | null; idleGeo: THREE.BufferGeometry | null; frames: THREE.BufferGeometry[]; lod: 0 | 1 | 2; gait: number; ownShadow: boolean; dodge: number;
  prop: THREE.Object3D | null;
  mode: Mode; modeT: number; seed: number;
  // walking
  path: Path | null; s: number; dir: 1 | -1; speed: number; curSpeed: number; nextPause: number; chatCd: number; partner: Npc | null;
  // static chatting pairs
  pairSeed: number; pairSlot: number;
  // life
  waveT: number; waveCd: number; greeted: boolean; lineN: number; dist: number; acc: number; tick: number;
  hidden: boolean; wantHidden: boolean; homeT: number; fade: number; height: number; strikeDone: boolean;
  ipos: THREE.Vector3;
  /** 0..1: melted out of someone else's conversation shot (stood between the lens and the speaker) */
  shotK?: number;
}

function makePose(): HumanPose {
  return { time: 0, locomotion: 'ground', speed: 0, moveX: 0, moveZ: 0, vy: 0, landT: 9, weapon: 'none', drawn: false, action: null, actionT: 0, aimPitch: 0, lean: 0, rollT: 0, lookYaw: 0, lookPitch: 0, climbPhase: 0 };
}
/** distance on the ground from p to the segment a-b, carried on `over` metres past b */
function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number, over: number) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1 + over / L, ((px - ax) * dx + (pz - az) * dz) / (L * L)));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}
/** how close the hero may stand to anyone before he is eased away, metres between centres */
const SOFT_R = 0.75;
/**
 * Dialogue: how far from the speaker the hero is stood, and how far in front of him the close-up's lens stays at
 * the least, so his shoulder and whatever he carries on his back (a sword hilt, a pike, a rifle) are behind it.
 */
const TALK_DISTANCE = 2.15;
// The six camp shops share a back shelf just behind the trader's eyes.
// Talk across the worktop even if Rook approached from the stockroom.
function speakerYaw(n: Npc, dx: number, dz: number) {
  const yaw = Math.hypot(dx, dz) > .05 ? Math.atan2(dx, dz) : n.yaw;
  if (!n.id.startsWith('vend_b') && n.id !== 'weapons') return yaw;
  return n.baseYaw + clamp(angleDiff(n.baseYaw, yaw), -.5, .5);
}
function hash(s: string) { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return Math.abs(h); }

function makePath(pts: Array<[number, number]>): Path {
  const p = pts.slice();
  // closed loop: drop a duplicated end point
  if (p.length > 2 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 0.2) p.pop();
  const cum = [0];
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { pts: p, cum, len: cum[cum.length - 1] };
}
function pathAt(p: Path, s: number, out: THREE.Vector3) {
  s = ((s % p.len) + p.len) % p.len;
  let i = 0;
  while (i < p.pts.length - 1 && p.cum[i + 1] < s) i++;
  const a = p.pts[i], b = p.pts[(i + 1) % p.pts.length], l = p.cum[i + 1] - p.cum[i], t = l > 1e-5 ? (s - p.cum[i]) / l : 0;
  return out.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
}

/** The contract board's pay signal arm: hanging down its post, and raised 60 degrees above level. */
const BOARD_ARM_DOWN = -Math.PI / 2, BOARD_ARM_UP = 1.05;

// ---- hand props ----
function broom(): THREE.Object3D {
  const g = new Geo();
  g.cyl(.016, .02, 1.14, 6, { at: [0, -.18, 0], color: PAL.woodLight, layer: T.PLANKS });
  g.cyl(.024, .045, .104, 6, { at: [0, -.696, 0], color: 0xb17a38, layer: T.BRASS });
  g.box(.36, .055, .078, { at: [0, -.76, 0], color: PAL.woodDark, layer: T.PLANKS, bevel: .008 });
  // Reed bundles fan out towards the kerb. Keep the tips on the
  // contact plane used to fit the shaft to each person's sweep.
  const straw = [0xc9984d, 0xb68039, 0xd5a560, 0xb87e42];
  for (let i = -5; i <= 5; i++) {
    const tip = -.98 + (Math.abs(i * 7) % 5) * .002;
    g.beam([i * .029, -.775, 0], [i * .036, tip, .012], .035, .056,
      { color: straw[(i + 5) % straw.length], layer: T.CANVAS, uv: 'fit', grad: .66 });
  }
  g.box(.34, .019, .069, { at: [0, -.813, .002], color: 0x853c26, layer: T.CANVAS });
  return g.mesh(worldMat());
}
function hammer(): THREE.Object3D {
  const g = new Geo();
  g.cyl(0.016, 0.02, 0.36, 6, { at: [0, 0.1, 0], color: PAL.wood, layer: T.PLANKS });
  g.box(0.075, 0.075, 0.17, { at: [0, 0.29, 0], color: PAL.steel, layer: T.METAL, bevel: 0.012 });
  return g.mesh(worldMat());
}
function crate(): THREE.Object3D {
  const g = new Geo();
  g.box(0.42, 0.32, 0.34, { color: PAL.crate, layer: T.CRATE, uv: 'fit', bevel: 0.02 });
  g.box(0.44, 0.045, 0.36, { at: [0, 0.145, 0], color: PAL.woodDark, layer: T.PLANKS });
  g.box(0.12, 0.08, 0.01, { at: [0, 0, 0.175], color: PAL.cyan, emit: 0.5 });
  return g.mesh(worldMat());
}

/**
 * Everyone in Brasswick: quest givers, shopkeepers and the folk who sweep, hammer, gossip and wander.
 * Owns their rigs, nameplates, interact prompts, the dialogue camera, and the board / trophy wall prompts.
 */
export class Npcs implements System {
  list: Npc[] = [];
  group = new THREE.Group();
  private town: TownInfo | null;
  private paths: Path[] = [];
  private queue: Npc[] = [];
  private talking: Npc | null = null;
  get speaker() { return this.talking; }
  private talkOpen = false;
  /** the conversation's performance: how far the speaker's hands are into a gesture, the mouth's opening, a nod's progress (-1 none) */
  private talkK = 0; private mouth = 0; private nodT = -1; private nodHooked = false;
  /** the key and the rim on the speaker's face: who is lit and how far it has come up */
  private lit: Npc | null = null; private litK = 0; private litRim = 0.65;
  private camPos = new THREE.Vector3();
  private marks = new Map<string, '' | 'y' | 'g' | 't'>();
  private pollT = 0; private claimable = false; private frame = 0; private night = false;
  private boardArm: THREE.Group | null = null; private boardLens: THREE.Object3D | null = null; private boardBlank: THREE.Object3D | null = null; private boardPos = new THREE.Vector3(); private trophyPos = new THREE.Vector3();
  private time = 0;
  private danceTime = 0;
  private life!: TownLife;
  private sky!: DropWatch;
  private party = false;

  constructor(private game: Game) {
    const g = game;
    this.town = (g.town as TownInfo | null) ?? null;
    g.scene.add(this.group);
    if (!this.town || !g.human?.makeHumanoid) { this.town = null; g.addSystem(this); return; }
    const town = this.town;
    this.sky = new DropWatch(g);
    this.paths = town.walkPaths.map(makePath);
    // The old diagonal crosses the stone lip of the well. Take its west side.
    const court = town.walkPaths[3];
    if (court) this.paths[3] = makePath([...court.slice(0, 6), [-41.4, 30.9], [-39.8, 32.8], ...court.slice(6)]);
    // Join the shopping street and the fountain loop. Two directions give the
    // surveyor and the apprentice a chance to meet on either side of town.
    const street = town.walkPaths[0], ring = town.walkPaths[1];
    // The south pavement skirts the lamp and Odell's meeting spot.
    // Cutting across the plaza sent Edda through the space between
    // Rook and the camera just as the player took their first steps.
    if (street && ring) this.paths[6] = makePath([
      ...street, ...ring.slice(7), ...ring.slice(1, 5),
      [-32.3, 8.3], [-37, 8.2], [-38.6, 6.55],
    ]);
    const looks: Record<string, HumanLook> = g.human.TOWN_LOOKS ?? {};

    const add = (id: string, spot: NpcSpot | null) => {
      const key = KEY_IDS.includes(id), folk = FOLK[id] ?? null, nm = NPC_NAMES[id];
      const look = folk?.look ?? looks[id] ?? looks['folk' + (1 + (hash(id) % 12))] ?? { kind: 'townsfolk' };
      const seed = (hash(id) % 1000) / 1000;
      const n: Npc = {
        id, name: nm?.name ?? folk?.name ?? spot?.role ?? 'Townsperson', title: nm?.title ?? folk?.title ?? spot?.role ?? 'Brasswick local', key, folk,
        idle: spot?.idle ?? 'stand', look,
        x: spot?.x ?? 0, y: 0, z: spot?.z ?? 0, yaw: spot?.yaw ?? 0, baseYaw: spot?.yaw ?? 0, grounded: false,
        rig: null, meshes: [], pose: makePose(), prop: null, farProp: null, propIdle: null, propFrames: [], proxy: null, idleGeo: null, frames: [], lod: 0, gait: 0, ownShadow: true, dodge: 0,
        mode: 'post', modeT: 0, seed,
        path: null, s: 0, dir: 1, speed: 1.5, curSpeed: 0, nextPause: 12 + seed * 25, chatCd: 10 + seed * 20, partner: null,
        pairSeed: 0, pairSlot: -1,
        waveT: 0, waveCd: 0, greeted: false, lineN: hash(id) % 2, dist: 999, acc: 0, tick: hash(id) % 6,
        hidden: false, wantHidden: false, homeT: 0, fade: 1, height: 1.75 * (look.height ?? 1), strikeDone: false,
        ipos: new THREE.Vector3(), job: null, guest: null, watching: false,
      };
      n.pose.time = seed * 40;
      const w = folk?.walk;
      if (w && this.paths[w.path]) {
        n.path = this.paths[w.path]; n.dir = w.dir; n.speed = w.speed; n.s = w.start * n.path.len; n.mode = 'walk';
        // walkers that carry keep carrying; everyone else just strolls
        if (n.idle !== 'carry') n.idle = 'stand';
        pathAt(n.path, n.s, _v); n.x = _v.x; n.z = _v.z;
        pathAt(n.path, n.s + n.dir * 0.5, _v2); n.yaw = n.baseYaw = Math.atan2(_v2.x - n.x, _v2.z - n.z);
      }
      n.job = makeWork(n);
      if (n.job) {
        const run = n.job.post.run;
        if (run) {
          n.mode = 'walk'; n.path = makePath([run.from, run.to]); n.speed = run.speed;
        } else if (n.idle === 'talk') n.idle = 'stand';
      }
      n.y = g.terrain.h(n.x, n.z);
      n.ipos.set(n.x, n.y + 0.6, n.z);
      this.list.push(n);
      // prompt
      g.interact.add({
        id: 'npc_' + id, pos: n.ipos, icon: 'chat', priority: key ? 1 : 0,
        get radius() {
          // Leave a stride to brake after passing Odell on the first run.
          // Only a prompt already earned on the street gets that margin.
          if (id === 'quest1' && !g.state.d.quests.q_welcome && g.interact.current === this &&
              Math.abs(g.player.pos.z-n.z) < 2.8) return 4.8;
          return key ? 3.3 : 2.8;
        },
        label: () => (key ? `Talk to ${id === 'quest3' ? g.npcName(id) : n.name}` : n.name),
        // a job to offer or to hand in: this prompt wins over anything else in reach
        boost: () => { const m = g.quests?.marker(id); return m === 'y' || m === 't' ? 4 : 0; },
        enabled: () => {
          if (g.interior || n.hidden || n.fade <= .45 || !n.rig || this.talking || !g.panels) return false;
          // After the theft the next action is to follow the running crate.
          // A deliberate turn back still lets you talk to Odell at once.
          if (id === 'quest1' && g.state.d.quests.q_welcome?.state === 'active' && !g.state.flag('shift_trail')) {
            const p = g.player.pos, yaw = g.cameraRig.yaw;
            if ((n.x-p.x)*Math.sin(yaw) + (n.z-p.z)*Math.cos(yaw) > 0) return false;
          }
          if (key) return true;
          // A passer-by behind the camera must not steal the context button.
          // Leave the first view down the street to Odell until Rook sets off.
          const p = g.player.pos;
          if (!g.state.d.quests.q_welcome && Math.hypot(p.x-ARRIVAL.x,p.z-ARRIVAL.z) < 1.8) return false;
          const yaw = g.cameraRig.yaw;
          if ((n.x-p.x)*Math.sin(yaw) + (n.z-p.z)*Math.cos(yaw) > 0) return false;
          _v.set(n.x,n.y+1.45,n.z).project(g.camera);
          return Math.abs(_v.x)<.96 && Math.abs(_v.y)<1 && Math.abs(_v.z)<1;
        },
        onUse: () => this.startTalk(n),
      });
      return n;
    };
    for (const spot of town.npcs) add(spot.id, spot);
    for (const id of EXTRA_WALKERS) if (FOLK[id] && !this.list.some((n) => n.id === id)) add(id, null);
    // pair up the gossips so one talks while the other listens
    const talkers = this.list.filter((n) => n.idle === 'talk' && n.mode === 'post');
    for (const a of talkers) {
      if (a.pairSlot >= 0) continue;
      const b = talkers.find((o) => o !== a && o.pairSlot < 0 && Math.hypot(o.x - a.x, o.z - a.z) < 3);
      a.pairSlot = 0; a.pairSeed = a.seed * 9;
      if (b) { b.pairSlot = 1; b.pairSeed = a.pairSeed; }
    }
    this.queue = this.list.slice();
    this.life = new TownLife(g, this.group, this.list);

    // ---- map markers ----
    const poi = (id: string, icon: string, color: string, big = false) => {
      const n = this.list.find((x) => x.id === id);
      if (n) g.pois.push({ id: 'npc_' + id, x: n.x, z: n.z, icon,
        get label() { return id === 'quest3' ? g.npcName(id) : n.name; }, color, big });
    };
    poi('quest1', 'quests', '#ffc94a', true); poi('quest2', 'quests', '#ffc94a'); poi('quest3', 'quests', '#ffc94a');
    poi('tinker', 'hammer', '#ffc46a'); poi('weapons', 'sword', '#ffb968'); poi('stable', 'horse', '#7dffb0');

    // ---- contract board + trophy wall ----
    {
      const b = town.board, fx = Math.sin(b.yaw), fz = Math.cos(b.yaw);
      this.boardPos.set(b.x + fx * 1.3, g.terrain.h(b.x, b.z) + 0.6, b.z + fz * 1.3);
      g.interact.add({ id: 'contract_board', pos: this.boardPos, radius: 3.4, icon: 'board', priority: 1,
        label: () => (this.claimable ? 'Contract Board · reward ready' : 'Contract Board'),
        enabled: () => !g.interior && !!g.panels && !this.talking, onUse: () => g.panels?.board() });
      g.pois.push({ id: 'board', x: b.x, z: b.z, icon: 'board', label: 'Contract Board', color: '#ffc94a' });
      // A pay signal on the board's east post: the arm hangs down the post until a bounty is ready, then
      // swings up clear of the roof with its amber lens lit. Board frame: +x along the board, +z its face.
      const sig = new THREE.Group(), arm = new THREE.Group();
      sig.position.set(b.x - fx * 0.4, b.y - 1.95, b.z - fz * 0.4); sig.rotation.y = b.yaw;
      const fixed = new Geo(), swing = new Geo(), lit = new Geo(), dark = new Geo(), IRON = 0x4a4f52, BRASS = 0xb39a5c;
      fixed.box(0.34, 0.08, 0.34, { at: [2.3, 3.7, 0], color: IRON, layer: T.METAL });
      fixed.box(0.34, 0.08, 0.34, { at: [2.3, 3.3, 0], color: IRON, layer: T.METAL });
      fixed.box(0.34, 0.1, 0.1, { at: [2.6, 3.5, 0], color: IRON, layer: T.METAL });
      fixed.box(0.06, 0.48, 0.2, { at: [2.47, 3.5, 0], color: IRON, layer: T.METAL });
      fixed.cyl(0.05, 0.05, 0.3, 8, { at: [2.74, 3.5, 0], rot: [Math.PI / 2, 0, 0], color: BRASS, layer: T.BRASS });
      swing.box(1.32, 0.15, 0.05, { at: [0.5, 0, 0.1], color: PAL.orange, layer: T.PLANKS, uvScale: 0.5 });
      for (const x of [0.42, 0.86]) swing.box(0.16, 0.154, 0.054, { at: [x, 0, 0.1], color: 0xefe6d2 });
      swing.box(0.24, 0.22, 0.1, { at: [-0.26, 0, 0.1], color: IRON, layer: T.METAL, bevel: 0.02 });
      swing.cyl(0.33, 0.33, 0.06, 20, { at: [1.45, 0, 0.1], rot: [Math.PI / 2, 0, 0], color: BRASS, layer: T.BRASS });
      swing.torus(0.33, 0.035, 6, 22, { at: [1.45, 0, 0.1], color: IRON, layer: T.METAL });
      lit.cyl(0.23, 0.23, 0.1, 18, { at: [1.45, 0, 0.1], rot: [Math.PI / 2, 0, 0], color: 0xffc94a, emit: 2.2 });
      dark.cyl(0.23, 0.23, 0.1, 18, { at: [1.45, 0, 0.1], rot: [Math.PI / 2, 0, 0], color: 0x5a4424, layer: T.METAL });
      const lens = lit.mesh(worldMat()), blank = dark.mesh(worldMat());
      arm.position.set(2.74, 3.5, 0); arm.rotation.z = BOARD_ARM_DOWN; lens.visible = false;
      arm.add(swing.mesh(worldMat()), lens, blank); sig.add(fixed.mesh(worldMat()), arm);
      this.group.add(sig); this.boardArm = arm; this.boardLens = lens; this.boardBlank = blank;
      const t = town.trophyWall, tx = Math.sin(t.yaw), tz = Math.cos(t.yaw);
      this.trophyPos.set(t.x + tx * 1.5, g.terrain.h(t.x, t.z) + 0.6, t.z + tz * 1.5);
      g.interact.add({ id: 'trophy_wall', pos: this.trophyPos, radius: 3.6, icon: 'trophy', priority: 1, label: 'Trophy Wall',
        enabled: () => !g.interior && !!g.panels && !this.talking, onUse: () => g.panels?.trophies() });
      g.pois.push({ id: 'trophies', x: t.x, z: t.z, icon: 'trophy', label: 'Trophy Wall', color: '#c9cfd8' });
    }
    g.plateFns.push(() => this.plates());
    g.addSystem(this);
  }

  /** Looked up by other systems (e.g. to stage something at a named NPC). */
  find(id: string) { return this.list.find((n) => n.id === id) ?? null; }

  // ------------------------------------------------------------------ building
  private build(n: Npc) {
    const g = this.game;
    const rig: HumanoidRig = g.human.makeHumanoid(n.look);
    for (const m of rig.materials) m.wholeBodyFade = true;
    n.rig = rig;
    rig.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) n.meshes.push(o as THREE.Mesh); });
    // real floor height (paving, steps, shop floors); spots inside a building's collider keep the terrain height
    const h = g.physics.raycast(_v.set(n.x, n.y + 1.3, n.z), DOWN, 2.4, RAY_WORLD);
    if (h && h.dist > 0.08) n.y = n.y + 1.3 - h.dist;
    // The thin decorative paving has no collider of its own.
    if (n.job || n.path) n.y = Math.max(.05, n.y);
    n.grounded = true;
    rig.root.position.set(n.x, n.y, n.z); rig.root.rotation.y = n.yaw;
    if (n.idle === 'sweep') { n.prop = broom(); rig.sockets.handR.add(n.prop); }
    else if (n.idle === 'hammer') { n.prop = hammer(); rig.sockets.handR.add(n.prop); }
    else if (n.idle === 'carry' && !n.job) { n.prop = crate(); rig.root.add(n.prop); }
    if (n.prop) {
      const held = n.prop as THREE.Mesh;
      attachHandProp(n, held);
      n.meshes.push(held);
    }
    rig.root.visible = false;
    this.group.add(rig.root);
    // settle into the pose before the first visible frame
    this.pose(n, 0.016); rig.update(0.3, n.pose);
    this.bake(n);
  }

  /** One merged snapshot of the rig (and whatever it holds) in its current pose, in root space. */
  private snapshot(n: Npc): THREE.BufferGeometry | null {
    // a skinned rig bakes its own posed, low-detail surface (what it holds in its hands stays with the rig)
    const bake = (n.rig as HumanoidRig & { bake?: () => THREE.BufferGeometry }).bake;
    if (bake) return bake();
    const root = n.rig!.root;
    root.updateWorldMatrix(true, true);
    _mi.copy(root.matrixWorld).invert();
    const parts: THREE.BufferGeometry[] = [];
    for (const m of n.meshes) {
      let g = m.geometry.clone();
      if (!g.index) { const gi = new THREE.BufferGeometry().copy(g); gi.setIndex([...Array(g.attributes.position.count).keys()]); g.dispose(); g = gi; }
      for (const k of Object.keys(g.attributes)) if (!SNAP_ATTRS.includes(k)) g.deleteAttribute(k);
      g.applyMatrix4(_m.multiplyMatrices(_mi, m.matrixWorld));
      parts.push(g);
    }
    let out: THREE.BufferGeometry | null = null;
    try { out = mergeGeometries(parts, false); } catch { out = null; }
    for (const g of parts) g.dispose();
    return out;
  }
  /** Bake the far-LOD frames: an idle pose for everyone, a walk cycle for walkers, a work loop for the busy. */
  private bake(n: Npc) {
    const rig = n.rig as HumanoidRig & { anim?: { phase: number } }, p = n.pose, keep = { ...p };
    const loop = !n.path && (n.idle === 'hammer' || n.idle === 'sweep' || n.idle === 'talk');
    p.action = n.idle === 'carry' ? 'carry' : null; p.actionT = 0; p.speed = 0; p.moveZ = 0; p.focusDistance = undefined; p.lookYaw = 0; p.lookPitch = 0;
    p.locomotion = n.idle === 'sit' && !n.path ? 'sit' : 'ground';
    const settle = (dt: number) => { p.time += dt; rig.update(dt, p); this.fitProp(n); };
    settle(0.3); settle(0.3);
    n.idleGeo = this.snapshot(n);
    // where the thing in their hands is in each baked pose, so the far stand-in keeps it
    const held = () => { n.prop!.updateWorldMatrix(true, false); return new THREE.Matrix4().copy(rig.root.matrixWorld).invert().multiply(n.prop!.matrixWorld); };
    if (n.prop) n.propIdle = held();
    if (n.path) {
      p.speed = n.speed; p.moveZ = 1; settle(0.3); settle(0.3);
      for (let k = 0; k < WALK_FRAMES; k++) { if (rig.anim) rig.anim.phase = k / WALK_FRAMES; settle(0.002); const f = this.snapshot(n); if (f) { n.frames.push(f); if (n.prop) n.propFrames.push(held()); } }
    } else if (loop) {
      p.action = n.idle as HumanAction;
      for (let k = 0; k < LOOP_FRAMES; k++) { p.actionT = k / LOOP_FRAMES; settle(0.25); const f = this.snapshot(n); if (f) { n.frames.push(f); if (n.prop) n.propFrames.push(held()); } }
    }
    Object.assign(p, keep); settle(0.3);
    if (!n.idleGeo) return;
    const proxy = new THREE.Mesh(n.idleGeo, rig.materials[0]);
    proxy.castShadow = false; proxy.receiveShadow = true; proxy.visible = false;
    if (n.idleGeo.hasAttribute('aSlot')) cullBakedPose(proxy);
    this.group.add(proxy); n.proxy = proxy;
    const held0 = n.prop as THREE.Mesh | null;
    if (held0?.isMesh && n.propIdle) {
      const far = new THREE.Mesh(held0.geometry, held0.material);
      far.matrixAutoUpdate = false; far.castShadow = false; far.receiveShadow = true; far.visible = false;
      this.group.add(far); n.farProp = far;
    }
  }

  /** Alpha-hash dissolve on the rig's own materials (1 = solid, and back to the cheap opaque path). */
  private setFade(n: Npc, f: number) {
    if (!n.rig) return;
    const on = f < 1;
    for (const m of n.rig.materials) {
      if (m.alphaHash !== on) { m.alphaHash = on; m.needsUpdate = true; }
      m.opacity = on ? f : 1;
    }
    if (n.prop) n.prop.visible = f > 0.5;
  }

  // ------------------------------------------------------------------ dialogue
  private startTalk(n: Npc) {
    const g = this.game, panels = g.panels;
    if (!panels || this.talking) return;
    this.talking = n; this.talkOpen = false;
    n.pose.recital = beginRecital(n.id);
    n.partner = null; n.mode = 'dialog'; n.modeT = 0; n.waveT = 0;
    if (n.key) panels.open('talk', { npc: n.id, line: n.folk ? n.folk.lines[n.lineN++ % n.folk.lines.length] : undefined });
    else {
      const lines = n.folk?.lines ?? ['Lovely day for it.'];
      const reply = n.id.startsWith('folk') ? streetTalk(n.id, n.lineN, g.state, this.party, !!this.sky.active, this.sky.recent > 0) : undefined;
      panels.open('talk', { npc: n.id, name: n.name, title: n.title, line: reply ?? lines[n.lineN % lines.length] });
      n.lineN++;
    }
    g.sfx('dialog_blip');
    // Frame the exchange from where the player actually stood. The camera
    // can cross a shop counter, but the player must stay on the same side.
    this.frameSpeaker(n);
    this.talkK = 0; this.mouth = 0; this.nodT = -1;
    // a deal struck (a job taken, a job handed in) gets a nod
    if (!this.nodHooked) { this.nodHooked = true; g.state.events.on('questUpdate', () => { if (this.talking) this.nodT = 0; }); }
  }
  /** Choose the side of the conversation once, before the blend begins. */
  private placeTalkLens(n: Npc, eye: THREE.Vector3, yaw: number, distance: number) {
    const { physics, cameraRig } = this.game;
    // Shoot across Odell's open hand. Preserve the usual shoulder and distance
    // whenever the whole face is clear, including room for a nod or a turn.
    const side = n.look.lead === 'odell' || (hash(n.id) & 1) ? 1 : -1;
    const shoulder = Math.atan2(.55, distance);
    const radius = Math.hypot(distance, .55);
    const lift = n.id === 'quest_b1' ? .24 : .075; // above Tally's ledger
    const lens = this.camPos;
    // Thin decorative shafts (including the Quest Hall stair lamps) have
    // neither colliders nor camera triangles. Check for a raised footing
    // under nearby lights so a hanging lamp above a shop stays out of this.
    const postClearance = .41; // shaft plus room for a turning head
    const posts = this.town?.lanterns.filter(l => {
      const h = l.y - eye.y;
      if (h < -.25 || h > 1.6 || Math.hypot(l.x - n.x, l.z - n.z) > radius + postClearance) return false;
      return h < .35 || !!physics.raycast(_v.set(l.x, eye.y, l.z), DOWN, 1, RAY_WORLD);
    }) ?? [];
    let best = -1;
    for (const angle of [shoulder, -shoulder, 0, .56, -.56, .82, -.82, 1.05, -1.05, 1.3, -1.3, 1.5, -1.5]) {
      // A side view is a last resort for someone backed against a wall.
      if (Math.abs(angle) > 1.05 && best > 1.2) break;
      const a = yaw - side * angle, sx = Math.sin(a), sz = Math.cos(a);
      const test = _v.set(n.x + sx * radius, eye.y + lift, n.z + sz * radius);
      // Never reject a view for a lamp behind the speaker. If every angle
      // is crowded, keep the option of shortening the shot before the post.
      let post = Infinity;
      for (const p of posts) {
        const x = p.x - n.x, z = p.z - n.z;
        if (x * sx + z * sz > 0 && Math.abs(x * sz - z * sx) < postClearance) {
          post = Math.min(post, Math.max(0, Math.hypot(x, z) - postClearance));
        }
      }
      const dir = _v2.subVectors(test, eye);
      const len = dir.length();
      dir.normalize();
      // The portrait capture tool has only a ray. In game sweep the whole
      // head, plus the mouth inside the five-ray outline of the scenery test.
      const solid = physics.spherecast ? physics.spherecast(eye, dir, len, .21, RAY_WORLD)
        : physics.raycast(eye, dir, len, RAY_WORLD)?.dist;
      const free = Math.min(post, solid ?? Infinity, cameraRig.occ?.sweep(eye, dir, len, .21) ?? Infinity,
        cameraRig.occ?.sweep(eye, dir, len, .115) ?? Infinity);
      if (free === Infinity) return lens.copy(test);
      // In a tight stall keep the longest clear shot.
      if (free > best) {
        best = free;
        lens.copy(eye).addScaledVector(dir, Math.max(.55, free - .12));
      }
    }
    return lens;
  }

  /**
   * One lens for the whole exchange. Recompose around the eyes as the choices move
   * from below the speaker to their right, without restarting the shot or the line.
   */
  private frameSpeaker(n: Npc) {
    const g = this.game, pl = g.player;
    const yaw = speakerYaw(n, pl.pos.x - n.x, pl.pos.z - n.z);
    const eye = new THREE.Vector3(n.x, n.y + n.height * .9 - (n.idle === 'sit' ? .5 : 0), n.z);
    n.rig?.eyes?.(eye);
    const lens = this.placeTalkLens(n, eye, yaw, TALK_DISTANCE);

    const look = new THREE.Vector3();
    let last = 0;
    const shot = {
      pos: () => lens,
      look: (t: number) => {
        // Let a walker finish turning to the player, then hold still through nods.
        if (t < .9 && n.rig?.eyes) eye.lerp(n.rig.eyes(_v), 1 - Math.exp(-6 * (t - last)));
        last = t;
        const aspect = g.camera.aspect, portrait = aspect <= 1;
        const depth = Math.hypot(lens.x - eye.x, lens.z - eye.z);
        const push = .96 + .08 * Math.exp(-t * .6);
        const halfHeight = (portrait ? Math.max(.64, .325 / aspect) : .59) * push;
        shot.fov = 2 * Math.atan2(halfHeight, depth) * 180 / Math.PI;
        // Keep the right column open on a sideways phone. Desktop captions are centred.
        const desktop = g.renderer.width >= 1100 && g.renderer.height >= 600;
        const shift = portrait || desktop ? 0 : .39 * aspect * halfHeight;
        _v.subVectors(eye, lens);
        look.copy(eye).addScaledVector(_v2.set(-_v.z, 0, _v.x).normalize(), shift);
        look.y -= (portrait ? .37 : .29) * halfHeight;
        return look;
      },
      fov: 40,
      focus: lens.distanceTo(eye),
      speakerOnly: true,
    };
    g.cameraRig.startCine(shot);
  }

  /**
   * The speaker's performance, taken from the line being said (ui/speech.ts: the conversation sheet reveals each
   * line at a reading pace and reports it there, so the mouth and the words end together and a tap that finishes
   * the line shuts the mouth). Open on a vowel, half on a consonant, shut on a space, a held breath at a comma or
   * a full stop. Keep the final thought under the choices, even after a tap reveals the line.
   */
  private perform(dt: number) {
    const recital = this.talking?.pose.recital;
    if (recital) {
      const { master, voice } = this.game.state.d.settings;
      recital.update(dt, speech, master && voice ? this.game.audio?.ctx?.currentTime : undefined);
    }
    const jaw = speech.jaw?.();
    // A slow caption mustn't start a second, silent reading after the take.
    const speaking = jaw !== undefined || (!recital?.voiced && speech.speaking);
    const ch = speech.text.charAt(Math.floor(speech.shown)).toLowerCase();
    const letter = ch >= 'a' && ch <= 'z';
    // (the letters pass at twice a speaking pace, so the jaw follows them eased, not letter by letter)
    this.mouth = damp(this.mouth, jaw ?? (!speaking ? 0 : 'aeiouy'.includes(ch) && letter ? 1 : letter ? 0.4 : 0.03), speaking ? 26 : 40, dt);
    this.talkK = damp(this.talkK, speaking ? 1 : 0, speaking ? 7 : 2.2, dt);
    if (this.nodT >= 0) { this.nodT += dt / 0.95; if (this.nodT >= 1) this.nodT = -1; }
  }
  /**
   * A key and a rim on the speaker's face for as long as the conversation lasts: a soft warm light a metre off
   * the face on the lens's side and above it, and a stronger edge from the rim their material already has. The
   * key is one of the two flash lights every lit material reads (gfx/fx.ts keeps their state), held, not fired.
   */
  private faceLight(dt: number) {
    const g = this.game;
    if (this.talking && this.lit !== this.talking) { this.unlight(); this.lit = this.talking; this.litRim = this.lit.rig?.materials[0]?.rim.value.w ?? 0.65; }
    const n = this.lit;
    if (!n) return;
    this.litK = damp(this.litK, this.talking === n ? 1 : 0, this.talking === n ? 7 : 6, dt);
    const slot = (g.fx as unknown as { lights?: Array<{ color: THREE.Color; life: number; dur: number; peak: number }> }).lights?.[1];
    if (this.talking !== n && this.litK < 0.02) { this.unlight(); return; }
    const m = n.rig?.materials[0];
    if (m) m.rim.value.w = this.litRim + 0.11 * this.litK;
    if (slot) {
      // A short throw from just above the eyeline catches the iris beneath a brim.
      // Keep the light anchored to the shot, even during the camera blend.
      const face = n.rig?.eyes?.(_v2) ?? _v2.set(n.x, n.y + n.height * .9, n.z);
      _v.set(this.camPos.x - face.x, 0, this.camPos.z - face.z).normalize();
      FLASHL[2].set(face.x + _v.x * .74 - _v.z * .48, face.y + .28, face.z + _v.z * .74 + _v.x * .48, 1.85);
      slot.color.setRGB(1, .87, .76);
      slot.peak = (this.night ? .82 : .94) * this.litK; slot.life = slot.dur = 1;
    }
  }
  private unlight() {
    const n = this.lit;
    if (!n) return;
    const m = n.rig?.materials[0];
    if (m) m.rim.value.w = this.litRim;
    const slot = (this.game.fx as unknown as { lights?: Array<{ life: number }> }).lights?.[1];
    if (slot) slot.life = 0;
    this.lit = null; this.litK = 0;
  }
  private endTalk() {
    const g = this.game, n = this.talking;
    if (!n) return;
    n.pose.recital = undefined;
    this.talking = null;
    g.cameraRig.endCine();
    n.mode = n.path ? 'walk' : 'post'; n.modeT = 0; n.chatCd = Math.max(n.chatCd, 12); n.nextPause = Math.max(n.nextPause, 8);
    // Let the shot blend back to the original orbit, including its pitch.
  }

  // ------------------------------------------------------------------ per-frame
  update(_dt: number, rdt: number) {
    const g = this.game, pl = g.player, dt = Math.min(0.1, _dt);
    if (!this.town) return;
    this.time += dt; this.frame++;
    const inside = !!g.interior;
    this.group.visible = !inside;
    if (inside) { if (this.talking) this.endTalk(); return; }

    const party = g.state.flag('shift_party') === 1;
    if (party !== this.party) {
      this.party = party; this.pollT = 0; this.danceTime = 0;
    }
    if (party) this.danceTime += dt;
    this.sky.update(dt);

    // build a couple of rigs per frame, nearest first
    if (this.queue.length) {
      this.queue.sort((a, b) => Math.hypot(a.x - pl.pos.x, a.z - pl.pos.z) - Math.hypot(b.x - pl.pos.x, b.z - pl.pos.z));
      for (let i = 0; i < 2 && this.queue.length; i++) this.build(this.queue.shift()!);
    }
    // slow polls: quest markers, bounties, night
    this.pollT -= rdt;
    if (this.pollT <= 0) {
      this.pollT = 0.4;
      for (const id of KEY_IDS) this.marks.set(id, g.quests.marker(id));
      this.claimable = g.quests.anyClaimable();
      this.night = g.env.isNight();
      // folk with day jobs drift home over the first minute of night, and back out again at dawn
      for (const n of this.list) {
        const want = !party && this.night && !!n.folk?.dayOnly;
        if (n.job?.kind === 'salvage') {
          n.job.closing = want;
          if (want && this.time >= 3) continue;
        }
        if (want !== n.wantHidden && n.homeT <= 0) n.homeT = this.time < 3 ? 0.01 : 2 + ((n.seed * 137) % 1) * 50;
        if (want === n.wantHidden) n.homeT = 0;
      }
    }
    if (this.boardArm) {
      const a = this.boardArm, up = damp(a.rotation.z, this.claimable ? BOARD_ARM_UP : BOARD_ARM_DOWN, 5, rdt);
      a.rotation.z = up;
      // the lens lights as the arm clears the roof and goes dark as it drops
      const on = this.claimable && up > 0.4;
      this.boardLens!.visible = on; this.boardBlank!.visible = !on;
    }

    // dialogue lifecycle: we opened the panel ourselves, so just watch for it to go away
    if (this.talking) {
      const cur = g.panels?.current ?? null;
      if (cur) this.talkOpen = true;
      const n = this.talking;
      if ((this.talkOpen && !cur) || (!cur && n.modeT > 0.5)) this.endTalk();
      else pl.faceYaw = Math.atan2(n.x - pl.pos.x, n.z - pl.pos.z);
      this.perform(rdt);
    }
    this.faceLight(rdt);

    // Move the actual speakers so the same prompt and plate follow them. The
    // party comes straight from the save even if the last scene never ran.
    for (const n of this.list) {
      if (!n.folk || n === this.talking || party === !!n.guest) continue;
      const old = n.guest;
      gather(n, party);
      if (old === n.guest) continue;
      if (n.guest) { n.guest.update(n, this.danceTime, 0, null); n.yaw = n.guest.yaw; }
      else {
        n.rig?.setDetail?.(true);
        if (this.night && n.folk.dayOnly) n.hidden = n.wantHidden = true;
      }
      n.fade = n.hidden ? 0 : .03; this.setFade(n, n.hidden ? 1 : n.fade);
    }
    this.walkerChats();
    const theft = g.hooks.storyScene?.() === 'theft';
    for (const n of this.list) {
      let dx = pl.pos.x - n.x, dz = pl.pos.z - n.z, d = Math.hypot(dx, dz);
      const drop = this.sky.active;
      n.watching = !!drop && this.talking !== n && !n.guest && !n.hidden &&
        inTown(n.x, n.z) && drop.eta < 5.35 - ((n.tick * .17 + n.seed) % 1) * .85;
      n.dist = d;
      n.modeT += dt;
      n.chatCd -= dt; n.waveCd -= dt;
      // someone else's conversation: a walker near the pair waits for it to end rather than stroll through the shot
      const tk = this.talking, nearTalk = !!tk && tk !== n && Math.hypot(n.x - tk.x, n.z - tk.z) < 6;
      // a body: the hero slides round anyone he walks into instead of through them (not while riding: the horse is
      // bigger), and never into a wall for it
      if (d < SOFT_R && !n.guest && !n.hidden && n.rig && pl.controllable && g.hooks.mountState?.() !== 'horse') {
        const k = SOFT_R - d, ux = d > 0.01 ? dx / d : 1, uz = d > 0.01 ? dz / d : 0;
        _v.set(pl.pos.x, pl.pos.y + 1.0, pl.pos.z); _v2.set(ux, 0, uz);
        if (!g.physics.raycast(_v, _v2, k + 0.4, RAY_WORLD)) { pl.pos.x += ux * k; pl.pos.z += uz * k; }
      }
      const motion = n.guest ?? n.job;
      if (n.guest) n.guest.update(n, this.danceTime, dt, tk?.guest ?? null);
      if (n.watching) {
        n.curSpeed = 0;
        if (n.idle !== 'sit') n.yaw = dampAngle(n.yaw, Math.atan2(this.sky.x - n.x, this.sky.z - n.z), 3.7, dt);
      } else if (motion && tk !== n) {
        const giveWay = n.job?.speed && d < 1.05 && dx * Math.sin(n.yaw) + dz * Math.cos(n.yaw) > 0;
        const blocked = !n.guest && (nearTalk || !!giveWay || n.hidden);
        if (!n.guest && !blocked) n.job!.update(n, dt);
        followMotion(n, motion, dt, blocked);
      } else if (n.path && !nearTalk) this.walk(n, dt, dx, dz, d);
      else if (n.path) { n.curSpeed = 0; n.pose.speed = 0; }
      dx = pl.pos.x - n.x; dz = pl.pos.z - n.z; n.dist = d = Math.hypot(dx, dz);
      n.ipos.set(n.x, n.y + 0.6, n.z);
      // townsfolk who go home at night slip away (and come back) only when nobody is close enough to see the pop
      if (n.homeT > 0 && (n.homeT -= dt) <= 0) n.wantHidden = !n.wantHidden;
      // going home: out of sight they just go; in sight they dissolve away (and back in) rather than pop
      if (n.wantHidden !== n.hidden && n !== this.talking) {
        if (d > 40 || !n.rig) { n.hidden = n.wantHidden; n.fade = n.hidden ? 0 : 1; this.setFade(n, 1); }
        else if (n.wantHidden) { n.fade -= dt / 0.9; if (n.fade <= 0) { n.hidden = true; n.fade = 0; this.setFade(n, 1); } else this.setFade(n, n.fade); }
        else { n.hidden = false; n.fade = 0.02; this.setFade(n, n.fade); }
      } else if (!n.hidden && n.fade < 1) { n.fade = Math.min(1, n.fade + dt / 0.9); this.setFade(n, n.fade); }
      // in the talk shot (within 0.9 m of the line from the lens to the speaker, or just behind the speaker): melt away
      const inShot = !!tk && tk !== n && !n.hidden && segDist(n.x, n.z, this.camPos.x, this.camPos.z, tk.x, tk.z, 1.6) < 0.9 ? 1 : 0;
      if (inShot || (n.shotK ?? 0) > 0) {
        n.shotK = damp(n.shotK ?? 0, inShot, 9, rdt);
        if (n.shotK < 0.01 && !inShot) { n.shotK = 0; this.setFade(n, n.fade); } else this.setFade(n, Math.min(n.fade, 1 - n.shotK));
      }
      const rig = n.rig;
      if (!rig) continue;
      const vis = !n.hidden && d < SHOW_DIST && !(theft && inCourierShot(n.x, n.z));
      if (n.guest) rig.setDetail?.(d < 10 || n === tk);
      if (n.prop) n.prop.visible = !n.guest && n !== tk && n.fade > .5 && (n.shotK ?? 0) < .5;
      // LOD 0: the rig, casting its own shadow. LOD 1: the rig, with one baked mesh casting the shadow for it.
      // LOD 2: just the baked mesh (one draw call instead of fourteen), a few frames of it for anyone who moves.
      const proxy = n.proxy, anim = (rig as HumanoidRig & { anim?: { phase: number } }).anim;
      if (proxy) {
        const was = n.lod;
        const live = n.guest ? 26 : n.watching ? 24 : 0;
        n.lod = n === this.talking ? 0 : d > Math.max(live, was === 2 ? PROXY_IN : PROXY_OUT) ? 2 : d > (was === 0 ? SHADOW_OUT : SHADOW_IN) ? 1 : 0;
        if (was === 2 && n.lod !== 2 && anim && n.path) anim.phase = n.gait;
        const own = n.lod === 0;
        if (own !== n.ownShadow) {
          n.ownShadow = own;
          rig.setShadow?.(own);
          for (const m of n.meshes) m.castShadow = own && (Array.isArray(m.material) || m.material.depthWrite);
        }
        const pv = vis && n.lod > 0;
        if (proxy.visible !== pv) proxy.visible = pv;
        if (pv) {
          const mat = n.lod === 2 ? rig.materials[0] : SHADOW_ONLY;
          if (proxy.material !== mat) proxy.material = mat;
          proxy.castShadow = n.fade >= 1 && (n.lod === 1 || d < FAR_SHADOW);
          proxy.position.set(n.x, n.y, n.z); proxy.rotation.y = n.yaw;
          let geo = n.idleGeo!, at = n.propIdle;
          const F = n.frames.length;
          if (F) {
            let k = -1;
            if (n.path) { if (n.curSpeed > 0.3 && (n.mode === 'walk' || n.guest)) k = Math.floor(n.gait * F) % F; }
            else if (!n.guest && !n.watching && n.pose.action === n.idle) k = Math.floor(n.pose.actionT * F) % F;
            if (k >= 0) { geo = n.frames[k]; at = n.propFrames[k] ?? at; }
          }
          if (proxy.geometry !== geo) proxy.geometry = geo;
          if (n.farProp && n.lod === 2 && at) { proxy.updateMatrix(); n.farProp.matrix.multiplyMatrices(proxy.matrix, at); n.farProp.matrixWorldNeedsUpdate = true; }
        }
        if (n.farProp) { const fv = pv && !n.guest && n.lod === 2 && n.fade > 0.5; if (n.farProp.visible !== fv) n.farProp.visible = fv; }
      }
      if (rig.root.visible !== (vis && n.lod < 2)) rig.root.visible = vis && n.lod < 2;
      if (!vis) continue;
      if (n.lod === 2) {
        // keep the work loops and the gossips' turn-taking ticking without posing the rig
        if (motion) {
          n.pose.action = motion.action; n.pose.actionT = motion.t;
        } else if (!n.path && n.frames.length) {
          const period = n.idle === 'hammer' ? 1.15 : n.idle === 'sweep' ? 1.7 : 2.6;
          const mine = n.idle !== 'talk' || n.pairSlot < 0 || Math.floor((this.time + n.pairSeed) / 4.2) % 2 === n.pairSlot;
          n.pose.action = mine ? (n.idle as HumanAction) : null; n.pose.actionT = (this.time / period + n.seed) % 1;
        }
        continue;
      }
      // animation LOD: every frame up close, every other frame further out
      n.acc += dt;
      const every = d < NEAR_DIST ? 1 : 2;
      if ((this.frame + n.tick) % every !== 0) { rig.root.position.set(n.x, n.y, n.z); continue; }
      const step = Math.min(n.acc, 0.2); n.acc = 0;
      this.pose(n, step, dx, dz, d);
      rig.root.position.set(n.x, n.y, n.z); rig.root.rotation.y = n.yaw;
      rig.update(step, n.pose);
      this.fitProp(n);
    }
    this.life.update(this.party, this.danceTime, this.talking);
  }

  /** Path following with a carrot point, player avoidance and the odd pause. */
  private walk(n: Npc, dt: number, dx: number, dz: number, d: number) {
    const p = n.path!;
    if (n.mode === 'dialog') { n.curSpeed = damp(n.curSpeed, 0, 10, dt); n.yaw = dampAngle(n.yaw, Math.atan2(dx, dz), 7, dt); return; }
    if (n.mode === 'chat') {
      n.curSpeed = damp(n.curSpeed, 0, 8, dt);
      const o = n.partner;
      if (o) n.yaw = dampAngle(n.yaw, Math.atan2(o.x - n.x, o.z - n.z), 5, dt);
      if (n.modeT > 6.5 || !o || o.mode !== 'chat') { n.mode = 'walk'; n.modeT = 0; n.partner = null; n.chatCd = 50 + n.seed * 30; n.nextPause = 10 + n.seed * 20; }
      return;
    }
    if (n.mode === 'pause') {
      n.curSpeed = damp(n.curSpeed, 0, 8, dt);
      if (d < 5) n.yaw = dampAngle(n.yaw, Math.atan2(dx, dz), 3, dt);
      if (n.modeT > 3.2 + n.seed * 2) { n.mode = 'walk'; n.modeT = 0; n.nextPause = 16 + ((n.seed * 97 + this.time) % 24); }
      return;
    }
    // walk
    n.nextPause -= dt;
    if (n.nextPause <= 0 && n.idle !== 'carry') { n.mode = 'pause'; n.modeT = 0; return; }
    pathAt(p, n.s, _v);
    let cx = _v.x - n.x, cz = _v.z - n.z, cd = Math.hypot(cx, cz);
    let guard = 0;
    while (cd < 1.3 && guard++ < 6) { n.s += n.dir * 0.45; pathAt(p, n.s, _v); cx = _v.x - n.x; cz = _v.z - n.z; cd = Math.hypot(cx, cz); }
    let sx = cx / (cd || 1), sz = cz / (cd || 1), want = n.speed;
    // step around the player; give way if they stand right in front
    if (d < 2.6) {
      const ahead = (dx * sx + dz * sz) / (d || 1);
      const k = (2.6 - d) / 2.6;
      // push sideways, away from the player's side of our heading
      // pick a side once and commit to it, or a player standing dead ahead makes us dither
      const px = sz, pz = -sx, w = k * 1.8 * (ahead > -0.2 ? 1 : 0.3);
      if (!n.dodge) { const side = px * dx + pz * dz; n.dodge = side > 0.12 ? -1 : side < -0.12 ? 1 : -1; }
      sx += px * n.dodge * w; sz += pz * n.dodge * w;
      const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l;
      if (ahead > 0.6 && d < 1.15) want *= 0.6;
    } else if (d > 3.2) n.dodge = 0;
    // keep to the right of oncoming folk, and never share a paving slab with anyone
    for (const o of this.list) {
      if (o === n || o.hidden) continue;
      const ox = o.x - n.x, oz = o.z - n.z, od = Math.hypot(ox, oz);
      if (od > 2.2 || od < 1e-3) continue;
      const ahead = (ox * sx + oz * sz) / od;
      if (ahead > 0.1) { const w = ((2.2 - od) / 2.2) * 1.5; const rx = -sz, rz = sx; sx += rx * w; sz += rz * w; const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l; }
      if (od < 0.85) { n.x -= (ox / od) * (0.85 - od) * (o.path ? 0.5 : 1); n.z -= (oz / od) * (0.85 - od) * (o.path ? 0.5 : 1); }
    }
    n.curSpeed = damp(n.curSpeed, want, 4, dt);
    n.x += sx * n.curSpeed * dt; n.z += sz * n.curSpeed * dt;
    const anim = (n.rig as (HumanoidRig & { anim?: { phase: number } }) | null)?.anim;
    n.gait = anim && n.lod < 2 ? anim.phase : (n.gait + (Math.max(n.curSpeed, 0.6) * dt) / 1.45) % 1;
    // never end up inside the player
    if (d < 0.9 && d > 1e-3) { n.x -= (dx / d) * (0.9 - d); n.z -= (dz / d) * (0.9 - d); }
    n.yaw = dampAngle(n.yaw, Math.atan2(sx, sz), 6, dt);
    // follow the paving (gate thresholds, kerbs) with an occasional probe
    if ((this.frame + n.tick) % 12 === 0 && d < SHOW_DIST) {
      const h = this.game.physics.raycast(_v2.set(n.x, n.y + 1.2, n.z), DOWN, 2.4, RAY_WORLD);
      if (h && h.dist > 0.08) n.y = damp(n.y, Math.max(.05, n.y + 1.2 - h.dist), 30, 0.2);
    }
  }

  /** Two strollers who meet stop for a word. */
  private walkerChats() {
    if (this.frame % 10 !== 0) return;
    const ws = this.list;
    for (let i = 0; i < ws.length; i++) {
      const a = ws[i];
      if (!a.path || a.job || a.guest || a.watching || a.mode !== 'walk' || a.chatCd > 0 || a.hidden || a.idle === 'carry') continue;
      for (let j = i + 1; j < ws.length; j++) {
        const b = ws[j];
        if (!b.path || b.job || b.guest || b.watching || b.mode !== 'walk' || b.chatCd > 0 || b.hidden || b.idle === 'carry') continue;
        if (Math.hypot(a.x - b.x, a.z - b.z) > 2.6) continue;
        a.mode = b.mode = 'chat'; a.modeT = b.modeT = 0; a.partner = b; b.partner = a;
        a.pairSlot = 0; b.pairSlot = 1; a.pairSeed = b.pairSeed = this.time;
        return;
      }
    }
  }

  /** Decide what the body is doing this tick. */
  private pose(n: Npc, dt: number, dx = 0, dz = 0, d = 99) {
    const p = n.pose, talkingToMe = this.talking === n;
    p.time += dt;
    const motion = n.guest ?? n.job;
    p.lean = 0;
    let action: HumanAction = null, period = 1;
    p.locomotion = 'ground'; p.speed = 0; p.moveZ = 0; p.moveX = 0;
    let lookAtPlayer = d < 7.5, bodyTurn = 0;
    if (!talkingToMe && p.speak !== undefined) { p.speak = undefined; p.talkK = undefined; p.gesture = undefined; p.nod = 0; }

    if (talkingToMe) {
      // quest givers are firm about it, traders open-handed; the rest of the town is one of the three
      p.gesture = n.id.startsWith('quest') ? 1 : n.folk ? hash(n.id) % 3 : 0;
      p.talkK = this.talkK * (n.idle === 'sit' ? 0.6 : 1); p.speak = this.mouth; p.nod = this.nodT >= 0 ? this.nodT : 0;
      action = 'talk'; period = p.gesture === 1 ? 2.3 : 3.1;
      if (n.idle === 'sit') p.locomotion = 'sit';
      else if (!n.path) n.yaw = dampAngle(n.yaw, speakerYaw(n, dx, dz), 6, dt);
      lookAtPlayer = true;
    } else if (n.watching) {
      lookAtPlayer = false;
      n.waveT = 0;
      if (n.idle === 'sit') p.locomotion = 'sit';
      else if (n.idle === 'sweep') action = 'sweep';
      else if (n.job?.lift || n.idle === 'carry' && !n.job) action = 'carry';
      else if (!n.prop && (n.tick % 3 === 0 || n.id === 'folk6')) action = 'point';
    } else if (motion) {
      lookAtPlayer = !motion.action && d < 3.5;
      action = motion.action;
      p.speed = n.curSpeed;
      if (n.curSpeed > .15) {
        const heading = motion.side ? motion.yaw - Math.PI / 2 * motion.side : motion.yaw;
        p.moveX = Math.sin(n.yaw - heading); p.moveZ = Math.cos(n.yaw - heading);
      }
      p.lean = motion.lean;
    } else if (n.path) {
      p.speed = n.curSpeed; p.moveZ = n.curSpeed > 0.15 ? 1 : 0;
      if (n.idle === 'carry') { action = 'carry'; period = 1; }
      else if (n.mode === 'chat') {
        const mine = Math.floor((this.time - n.pairSeed) / 2.4) % 2 === n.pairSlot;
        if (mine) { action = 'talk'; period = 2.4; }
        lookAtPlayer = false;
      } else if (n.waveT > 0) { action = 'wave'; }
      else if (n.mode === 'pause' && d < 6 && n.waveCd <= 0 && n.modeT > 0.6) { n.waveT = 1.5; n.waveCd = 40; }
    } else {
      switch (n.idle) {
        case 'hammer': action = 'hammer'; period = 1.15; lookAtPlayer = d < 4; break;
        case 'sweep': action = 'sweep'; period = 1.7; lookAtPlayer = false; break;
        case 'carry': action = 'carry'; break;
        case 'sit': p.locomotion = 'sit'; break;
        case 'talk': {
          const mine = n.pairSlot < 0 || Math.floor((this.time + n.pairSeed) / 4.2) % 2 === n.pairSlot;
          if (mine) { action = 'talk'; period = 2.6; }
          lookAtPlayer = d < 3.5;
          break;
        }
        default: {
          // quest givers with work for you wave you over once per approach
          if (n.key) {
            const m = this.marks.get(n.id);
            if (d < 9 && !n.greeted && (m === 'y' || m === 't') && n.waveCd <= 0) { n.greeted = true; n.waveT = 1.6; n.waveCd = 25; }
            if (d > 16) n.greeted = false;
            if (d < 5.5) bodyTurn = clamp(angleDiff(n.baseYaw, Math.atan2(dx, dz)), -0.7, 0.7);
          }
          if (n.waveT > 0) action = 'wave';
        }
      }
      if (n.idle !== 'sit' && n.idle !== 'talk') n.yaw = dampAngle(n.yaw, n.baseYaw + bodyTurn, talkingToMe ? 6 : 2.2, dt);
      else if (n.idle === 'talk') n.yaw = dampAngle(n.yaw, n.baseYaw, 3, dt);
    }
    if (n.watching) { p.action = action; p.actionT = action === 'sweep' ? 0 : clamp((5.4 - this.sky.active!.eta) / 5.4, 0, 1); }
    else if (motion && !talkingToMe) { p.action = action; p.actionT = motion.t; }
    else if (n.waveT > 0) { n.waveT -= dt; p.action = 'wave'; p.actionT = clamp(1 - n.waveT / 1.6, 0, 1); }
    else if (talkingToMe) {
      // Keep the generic talk cycle still when the line drives the pose.
      p.actionT = !p.recital && p.action === 'talk' && this.talkK > .04 ? (p.actionT + dt * this.talkK / period) % 1 : 0;
      p.action = 'talk';
    } else if (action) {
      // loops run off the shared clock so the baked far-LOD frames (and shadows) stay in step with the rig
      p.action = action; p.actionT = (this.time / period + n.seed) % 1;
      if (action === 'hammer') this.hammerFx(n, p.actionT);
    } else p.action = null;

    // eyes on the player (or a lazy glance about)
    let ly = 0, lp = 0;
    p.focusDistance = undefined; p.eyeAt = undefined;
    if (n.watching) {
      const sky = this.sky, dx = sky.x - n.x, dz = sky.z - n.z;
      ly = clamp(angleDiff(n.yaw, Math.atan2(dx, dz)), -1.12, 1.12);
      lp = clamp(Math.atan2(sky.y - n.y - n.height, Math.hypot(dx, dz)), -.15, .7);
      p.eyeAt = sky;
    } else if (lookAtPlayer && d > 0.4) {
      // in conversation they look toward the dialogue camera, where the player is looking from, but not down
      // the lens: a third of the way across to the hero they are talking to, so it is a look and not a stare
      const cam = n.mode === 'dialog' ? this.game.camera.position : null;
      const toHero = angleDiff(n.yaw, Math.atan2(dx, dz));
      const toCam = cam ? angleDiff(n.yaw, Math.atan2(cam.x - n.x, cam.z - n.z)) : toHero;
      const rel = toCam + clamp(angleDiff(toCam, toHero), -0.5, 0.5) * 0.34;
      if (Math.abs(rel) < 2.0) {
        ly = clamp(rel, -1.05, 1.05);
        p.focusDistance = cam ? Math.hypot(cam.x - n.x, cam.z - n.z) : d;
        // the head turns part of the way; the eyes go all the way, to whoever is being spoken to
        if (cam) p.eyeAt = cam;
        lp = cam ? clamp((cam.y - n.y - n.height * 0.9) / Math.max(1, Math.hypot(cam.x - n.x, cam.z - n.z)), -0.3, 0.3) : clamp((1.6 - n.height * 0.92) / Math.max(1, d), -0.3, 0.3);
      }
    } else if (motion && !talkingToMe) {
      lp = motion.pitch;
      if (n.guest) ly = Math.sin(this.danceTime * Math.PI + n.tick) * .18;
    } else if (!action && p.locomotion === 'ground' && !n.path) {
      ly = Math.sin(p.time * 0.37 + n.seed * 9) * 0.35 * (Math.sin(p.time * 0.11 + n.seed * 5) > 0.2 ? 1 : 0.2);
    } else if (n.mode === 'pause') ly = Math.sin(n.modeT * 1.6) * 0.7;
    else if (n.mode === 'chat' && p.action !== 'talk') lp = Math.sin(this.time * 3.1) * 0.06 + 0.04;
    // Turn the eyes to the new mark first. Let the normal neck and chest
    // tracking catch up, without changing the actual lens or its look point.
    const cue = p.recital;
    if (cue && p.eyeAt && p.focusDistance) {
      const a = Math.atan2(p.eyeAt.x - n.x, p.eyeAt.z - n.z) + cue.yaw;
      cue.target.x = n.x + Math.sin(a) * p.focusDistance;
      cue.target.z = n.z + Math.cos(a) * p.focusDistance;
      cue.target.y = p.eyeAt.y + cue.pitch * p.focusDistance;
      p.eyeAt = cue.target;
      ly += cue.yaw * .72;
      lp += cue.pitch * .68;
    }
    p.lookYaw = damp(p.lookYaw, ly, 5, dt); p.lookPitch = damp(p.lookPitch, lp, 5, dt);
    if (Math.abs(p.lookYaw) < 0.002) p.lookYaw = 0.002; // keep the look layer engaged so it never pops
  }

  private hammerFx(n: Npc, t: number) {
    if (t < 0.5) { n.strikeDone = false; return; }
    if (n.strikeDone || t < 0.62 || n.dist > 26 || !n.prop) return;
    n.strikeDone = true;
    const g = this.game;
    n.prop.updateWorldMatrix(true, false);
    _v.set(0, 0.29, 0.06).applyMatrix4(n.prop.matrixWorld);
    g.fx.hitSparks(_v, UP, 0xffc46a, 0.5);
    g.sfx('hit_metal_light', { pos: _v, vol: 0.35, pitch: 1.25 + n.seed * 0.2 });
  }
  private fitProp(n: Npc) {
    const rig = n.rig!, prop = n.prop;
    if (!prop || n.guest) return;
    if (n.idle === 'sweep' && n.pose.action === 'sweep') {
      // Reach the paving from the lower hand, accounting for each worker's
      // build and the changing angle of the shaft during the stroke.
      const grip = rig.sockets.handR;
      grip.updateWorldMatrix(true, false);
      const e = grip.matrixWorld.elements;
      prop.scale.y = clamp((e[13] - n.y) / Math.max(.2, .98 * e[5]), .9, 1.34);
      return;
    }
    if (n.idle !== 'carry') return;
    // The crate rides between the two hands.
    rig.root.updateWorldMatrix(true, true);
    rig.sockets.handR.getWorldPosition(_v); rig.sockets.handL.getWorldPosition(_v2);
    _v.add(_v2).multiplyScalar(0.5);
    rig.root.worldToLocal(_v);
    prop.position.set(_v.x, _v.y + 0.06, _v.z + 0.1);
  }

  // ------------------------------------------------------------------ nameplates
  private plates() {
    const g = this.game, hud = g.hud;
    if (g.interior || !this.town) return;
    for (const n of this.list) {
      if (!n.rig || n.hidden) continue;
      const d = n.dist, sit = n.pose.locomotion === 'sit' ? 0.42 : 0;
      if (n.key) {
        if (d > 34) continue;
        const m = this.marks.get(n.id) ?? '';
        // Follow the rendered person, including seated and working poses.
        n.rig.sockets.head.getWorldPosition(_v);
        _v.y += 0.34;
        hud.plate('n' + n.id, _v, { name: n.id === 'quest3' ? g.npcName(n.id) : n.name, title: d < 16 ? n.title : undefined, cls: 'npc', mark: m, markText: m === 't' ? '?' : '!' });
      } else if (d < (n.guest ? 4.6 : 8) && n.fade > .45) {
        _v.set(n.x, n.y + n.height + 0.2 - sit + (n.pairSlot === 1 && !n.path ? 0.24 : 0), n.z);
        hud.plate('n' + n.id, _v, { name: n.name, title: d < 4.5 ? n.title : undefined, cls: 'npc', scale: 0.9 });
      }
    }
    // the board calls out when a bounty is ready
    const b = this.town.board;
    const bd = Math.hypot(b.x - g.player.pos.x, b.z - g.player.pos.z);
    if (bd < 36 && (this.claimable || bd < 12)) hud.plate('board', _v.set(b.x, b.y + 2.2, b.z), { name: 'Contract Board', title: this.claimable ? 'Reward ready' : 'Bounties', cls: 'npc', mark: this.claimable ? 'y' : '', markText: '!' });
    const t = this.town.trophyWall;
    if (Math.hypot(t.x - g.player.pos.x, t.z - g.player.pos.z) < 12) hud.plate('trophies', _v.set(t.x, t.y + t.h / 2 + 0.9, t.z), { name: 'Trophy Wall', cls: 'npc' });
  }
}
