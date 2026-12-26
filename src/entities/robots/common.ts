import * as THREE from 'three';
import { clamp01, damp } from '../../core/util';
import { Geo } from '../../gfx/geo';
import { WorldMaterial } from '../../gfx/material';
import { instantiate } from '../../gfx/models';
import type { Palette } from '../../gfx/models';
import { T } from '../../gfx/textures';
import type { RobotKind, RobotLook, RobotPose, RobotRig, RobotVariant } from './types';
import { foundryFinish } from './finish';
import { Impact } from './impact';
import { wreckContact } from './wreck';
import { fitShiftKit } from './shift-kit';

/** Per-variant paint job. */
export interface Paint {
  variant: RobotVariant;
  body: number; body2: number; steel: number; dark: number; rubber: number;
  glow: number; glow2: number; trim: number; wood: number; woodDark: number;
  /** emission strength for eyes / energy */
  e: number;
}
// The yards bought their machines from different shops. Their service liveries
// use oxides, ship paint and waxed timber, with small coloured instrument lenses.
const LIVERIES: Record<RobotKind, [number, number]> = {
  mite: [0x776850, 0x58685d], pallet: [0x9d794e, 0x505952],
  drone: [0x788b80, 0x4e625c], welder: [0x805341, 0x5b5045],
  riveter: [0x617780, 0x3c505a], sentry: [0x81785f, 0x536666],
  warden: [0x8d8164, 0x56675f], foreman: [0x9d7651, 0x514b41],
  titan: [0x795a40, 0x454b45],
};
export function paintFor(variant: RobotVariant, kind: RobotKind): Paint {
  const [body, body2] = LIVERIES[kind];
  const base = { variant, body, body2, steel: 0xacafa6, dark: 0x434742, rubber: 0x292b2a,
    glow: 0x88e0da, glow2: 0xe49958, trim: 0xb1996c, wood: 0x9b7954, woodDark: 0x72563f, e: 0.85 };
  switch (variant) {
    case 'rare':
      return { ...base, body: 0xcfccbb, body2: 0xa49677, steel: 0xabb0a4, dark: 0x534c50,
        glow: 0xb7a1c5, glow2: 0xd2b8ca, trim: 0xb69a64, wood: 0xb9a27f };
    case 'night':
      return { ...base, body: 0x495455, body2: 0x333d3e, steel: 0x84908c,
        glow: 0xf08cc1, glow2: 0x96dbe0, trim: 0x98a8a0, wood: 0x756859 };
    case 'elite':
      return { ...base, body: 0xa26649, body2: 0x724a39, glow: 0xddbb85,
        glow2: 0xdf985e, trim: 0xc2a06a, wood: 0x98714d };
    case 'nightElite':
      return { ...base, body: 0x4a5058, body2: 0x343d42, steel: 0x939a98,
        glow: 0xf6a0cb, glow2: 0xf9bd75, trim: 0xb6a07b, wood: 0x77695a };
    default: return base;
  }
}

const GEO_CACHE = new Map<string, THREE.BufferGeometry>();

/**
 * Rig scaffold: one shared WorldMaterial, cached part geometry (so spawning the 40th mite is
 * free), named sockets and a damped channel store that turns target poses into smooth motion.
 */
export class Rig implements RobotRig {
  root = new THREE.Group();
  /** scaled container all parts hang off */
  inner = new THREE.Group();
  height: number; radius: number;
  sockets: Record<string, THREE.Object3D> = {};
  materials: WorldMaterial[];
  mat: WorldMaterial;
  paint: Paint;
  scale: number;
  stats = { meshes: 0, tris: 0 };
  /** accumulated gait phase (radians) */
  gait = 0;
  animate: (dt: number, pose: RobotPose) => void = () => {};
  /**
   * The Broken slump, set by each robot: called after `animate` (which has posed the robot winded and
   * still) with k easing 0..1, to add the collapse on top: lids thrown open, heads hung, arms dropped.
   */
  slump: ((k: number, time: number) => void) | null = null;
  private brokenK = 0; private worn = false;
  private still: RobotPose | null = null;
  private cur: Record<string, number> | null = null;
  private key: string;
  private prevAction = '';
  readonly impact = new Impact();
  private readonly response: number;
  private floorOffset = new THREE.Vector3();
  private seat: ReturnType<typeof wreckContact> | null = null;
  /** seconds since the action last changed */
  since = 0;

  constructor(kind: RobotKind, look: RobotLook, baseHeight: number, baseRadius: number) {
    this.scale = look.scale ?? 1;
    this.response = (kind === 'titan' ? .48 : baseHeight >= 3 ? .70 : 1) / Math.sqrt(this.scale);
    this.paint = paintFor(look.variant, kind);
    this.key = `${kind}|${look.variant}`;
    this.height = baseHeight * this.scale; this.radius = baseRadius * this.scale;
    this.mat = new WorldMaterial({ rim: true });
    this.mat.rim.value.set(0.74, 0.71, 0.62, 0.085);
    if (look.variant === 'rare') this.mat.rim.value.set(0.82, 0.77, 0.74, 0.13);
    if (look.variant === 'night' || look.variant === 'nightElite') this.mat.rim.value.set(0.66, 0.78, 0.80, 0.15);
    this.materials = [this.mat];
    this.inner.scale.setScalar(this.scale);
    this.root.add(this.inner);
  }

  /**
   * Build the body from an authored model (art/robots/*.py). Returns its bones by name: they
   * are posed exactly like the pivot groups and part meshes of the procedural rigs. Bones named
   * `opt_<variant>` carry variant dressing and are dropped unless this rig is that variant
   * (night dressing also shows on night elites).
   */
  useModel(name: RobotKind, extra: Palette = {}): Record<string, THREE.Bone> {
    const p = this.paint, v = p.variant;
    const unused = (bone: string) => {
      if (!bone.startsWith('opt_')) return false;
      const tag = bone.split('_')[1];
      return !(tag === v || (tag === 'night' && v === 'nightElite'));
    };
    const inst = instantiate(name, { body: p.body, body2: p.body2, steel: p.steel, dark: p.dark, rubber: p.rubber, glow: p.glow, glow2: p.glow2, trim: p.trim, wood: p.wood, woodDark: p.woodDark, ...extra }, unused, undefined, { shadowLow: true });
    fitShiftKit(name, inst.mesh);
    inst.material.rim.value.copy(this.mat.rim.value);
    foundryFinish(inst.material, name === 'titan' ? 2.1 : 0.85, this.impact.wave);
    if (name !== 'titan') this.seat = wreckContact(inst.mesh);
    this.mat.dispose();
    this.mat = inst.material; this.materials = [this.mat];
    this.skinned = inst.mesh;
    this.inner.add(inst.root);
    this.stats.meshes++; this.stats.tris += inst.tris;
    return inst.bones;
  }
  private skinned: THREE.SkinnedMesh | null = null;
  /** Empty pivot group. */
  pivot(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  /** A moving part: geometry is built once per kind+variant and cached. Geometry origin = pivot. */
  part(name: string, parent: THREE.Object3D, x: number, y: number, z: number, build: (g: Geo) => void): THREE.Mesh {
    const k = `${this.key}/${name}`;
    let geo = GEO_CACHE.get(k);
    if (!geo) {
      const g = new Geo();
      g.uvScale(1.6);
      build(g);
      geo = g.build();
      GEO_CACHE.set(k, geo);
    }
    const m = new THREE.Mesh(geo, this.mat);
    m.castShadow = true; m.receiveShadow = true;
    m.position.set(x, y, z);
    parent.add(m);
    this.stats.meshes++;
    this.stats.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    return m;
  }
  socket(name: string, parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Object3D {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    this.sockets[name] = o;
    return o;
  }
  /** Damp the stored channels toward `tgt` and return the smoothed values. */
  blend<K extends string>(tgt: Record<K, number>, dt: number, lambda = 22): Record<K, number> {
    if (!this.cur) { this.cur = { ...tgt }; return this.cur as Record<K, number>; }
    const c = this.cur;
    const k = 1 - Math.exp(-lambda * dt);
    for (const key in tgt) {
      const v = c[key];
      c[key] = v === undefined ? tgt[key] : v + (tgt[key] - v) * k;
    }
    return c as Record<K, number>;
  }
  update(dt: number, pose: RobotPose) {
    if (pose.action !== this.prevAction) { this.prevAction = pose.action; this.since = 0; } else this.since += dt;
    this.impact.update(dt,pose,this.root,this.response);
    if (this.floorOffset.lengthSq()) {
      this.inner.position.sub(this.floorOffset);
      this.floorOffset.set(0,0,0);
    }
    // Clear the last status before solving any of the planted joints.
    if (this.worn) {
      this.inner.rotation.set(0,0,0);
      this.inner.position.set(0,0,0);
    }
    const broken = pose.action === 'broken';
    if (broken) {
      // helpless: no aim, no charge, the winded pose held still, then the slump on top of it
      const s = this.still ?? (this.still = { ...pose });
      Object.assign(s, pose); s.action = 'recover'; s.t = 0.5; s.speed = 0; s.aimYaw = 0; s.aimPitch = 0; s.charge = 0; s.cue = null;
      this.animate(dt, s);
    } else this.animate(dt, pose);
    this.brokenK += ((broken ? 1 : 0) - this.brokenK) * Math.min(1, dt * (broken ? 9 : 6));
    if (this.brokenK > 0.01 && pose.action !== 'death') {
      const k = this.brokenK * this.brokenK * (3 - 2 * this.brokenK), tm = pose.time;
      this.slump?.(k, tm);
      // lights nearly out, with the odd short spit from the opened core
      const spit = Math.sin(tm * 47) * Math.sin(tm * 13.1) > 0.7 ? 3.2 : 0;
      this.mat.emitMul.value += (0.16 + spit - this.mat.emitMul.value) * k;
    }
    // statuses, worn on the whole body
    const inner = this.inner, st = broken || pose.action === 'death' ? null : pose.status, tm = pose.time, sc = this.scale;
    if (st === 'burn') {
      // thrashing to put itself out
      inner.rotation.set(Math.sin(tm * 11.3) * 0.045, Math.sin(tm * 7.1) * 0.08, Math.sin(tm * 14.2) * 0.06);
      inner.position.set(0, Math.abs(Math.sin(tm * 9)) * 0.03 * this.height, 0);
      this.mat.emitMul.value *= 1.25 + Math.sin(tm * 21) * 0.35;
    } else if (st === 'shock') {
      // locked rigid, thrown about in snaps
      const snap = Math.floor(tm * 19), on = (snap * 7919) % 5 < 2;
      const r = (n: number) => (((snap + n) * 2654435761) % 1000) / 500 - 1;
      inner.rotation.set(on ? r(1) * 0.07 : 0, 0, on ? r(2) * 0.1 : 0);
      inner.position.set(on ? r(3) * 0.03 * this.radius : 0, 0, on ? r(4) * 0.03 * this.radius : 0);
      this.mat.emitMul.value *= on ? 2.4 : 0.5;
    } else if (st === 'jam') {
      // seized on one side: listing, juddering against the stuck part
      const j = Math.sin(tm * 11) > 0.55 ? 1 : 0;
      inner.rotation.set(0.05, 0, 0.13 + j * 0.035);
      inner.position.set(0, -0.02 * this.height + j * 0.008 * this.height, 0);
    }
    // A roof support may flicker, but its shoes cannot drift off the girder.
    if (!this.seat && st) {
      inner.rotation.set(0,0,0);
      inner.position.set(0,0,0);
    }
    this.worn = !!st;
    inner.scale.setScalar(sc);
    if (this.seat && pose.action === 'death') {
      this.root.updateWorldMatrix(true,true);
      const dy = this.seat(this.root.position.y + .004*sc, pose.t >= .88);
      this.floorOffset.set(0,dy,0).applyQuaternion(inverse.copy(this.root.quaternion).invert()).divide(this.root.scale);
      inner.position.add(this.floorOffset);
    }
    // badly damaged robots brown out: lights stutter below ~half health
    if (pose.damage > 0.5 && pose.action !== 'death') this.mat.emitMul.value *= 1 - (pose.damage - 0.5) * 1.1 * (Math.sin(pose.time * 31) * Math.sin(pose.time * 7.3) > 0.25 ? 1 : 0);
    // Pilot lamps sit behind smoked glass at rest; attack charge still gets the full range.
    this.mat.emitMul.value *= 0.66 + 0.34 * Math.max(pose.charge, pose.action.startsWith('attack') ? 1 : 0);
  }
  dispose() {
    this.root.removeFromParent();
    this.mat.dispose();
    this.skinned?.skeleton.dispose();
  }
}

// ---- curve helpers --------------------------------------------------------------------------
export const sat = clamp01;
export const ss = (a: number, b: number, t: number) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };
/** 0 at a, 1 at p, back to 0 at b (smooth both sides). */
export const bump = (t: number, a: number, p: number, b: number) => (t <= a || t >= b ? 0 : t < p ? ss(a, p, t) : 1 - ss(p, b, t));
/**
 * Anticipate-strike-recover: eases to -1 by `wind`, whips to +1 at `hit` (accelerating),
 * then settles to 0 by `end` with a little overshoot.
 */
export function strike(t: number, wind: number, hit: number, end = 1): number {
  if (t <= 0) return 0;
  if (t < wind) return -Math.sin((t / wind) * Math.PI * 0.5);
  if (t < hit) { const x = (t - wind) / (hit - wind); return -1 + 2 * x * x * x; }
  if (t < end) { const x = (t - hit) / (end - hit); return (1 - x) * (1 - x) * Math.cos(x * Math.PI * 1.5) ; }
  return 0;
}
/** Decaying spring wobble, 1 at t=0 falling to 0 at t=1. */
export const recoil = (t: number, freq = 3) => (t <= 0 || t >= 1 ? 0 : Math.pow(1 - t, 2) * Math.cos(t * Math.PI * freq));
export const easeOutBack = (t: number) => { const c1 = 1.70158, c3 = c1 + 1, x = clamp01(t) - 1; return 1 + c3 * x * x * x + c1 * x * x; };
export const easeIn = (t: number) => { const x = clamp01(t); return x * x; };
export const easeOut = (t: number) => { const x = 1 - clamp01(t); return 1 - x * x; };
/** Bouncing fall: 0 -> 1 with two bounces (for things hitting the floor). */
export function bounceOut(t: number): number {
  const x = clamp01(t), n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) { const y = x - 1.5 / d1; return n1 * y * y + 0.75; }
  if (x < 2.5 / d1) { const y = x - 2.25 / d1; return n1 * y * y + 0.9375; }
  const y = x - 2.625 / d1; return n1 * y * y + 0.984375;
}
export const act = (p: RobotPose, a: RobotPose['action']) => (p.action === a ? 1 : 0);
export { damp, T, Geo };

// ---- shared ornament builders ---------------------------------------------------------------
/** Rare: whip antenna with a little pennant. */
export function addFlag(g: Geo, x: number, y: number, z: number, h: number, p: Paint) {
  g.cyl(0.012 * h * 4, 0.018 * h * 4, h, 5, { at: [x, y + h / 2, z], color: p.dark, layer: T.FLAT });
  g.box(0.02, h * 0.3, h * 0.42, { at: [x, y + h * 0.82, z - h * 0.23], color: p.glow, emit: 0.5, layer: T.CANVAS });
  g.sphere(h * 0.07, 6, 4, { at: [x, y + h, z], color: p.glow2, emit: p.e, layer: T.FLAT });
}
/** Elite: crown-like sensor array (ring of prongs with lit tips). */
export function addCrown(g: Geo, x: number, y: number, z: number, r: number, p: Paint, n = 5) {
  g.cyl(r * 1.02, r * 1.08, r * 0.28, 10, { at: [x, y + r * 0.14, z], color: p.trim, layer: T.METAL });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 2;
    const px = x + Math.cos(a) * r * 0.92, pz = z + Math.sin(a) * r * 0.92;
    g.cone(r * 0.2, r * 0.7, 4, { at: [px, y + r * 0.6, pz], color: p.trim, layer: T.METAL });
    g.sphere(r * 0.1, 5, 4, { at: [px, y + r * 0.98, pz], color: p.glow, emit: p.e * 1.2, layer: T.FLAT });
  }
}
/** Night shift: a lit running-light bar. */
export function addLight(g: Geo, x: number, y: number, z: number, w: number, h: number, d: number, color: number, e = 1.6) {
  g.box(w, h, d, { at: [x, y, z], color, emit: e, layer: T.FLAT });
}
/** A glowing eye: bright disc with a dark housing ring. Faces +Z. */
export function addEye(g: Geo, x: number, y: number, z: number, r: number, p: Paint, housing = true) {
  if (housing) g.cyl(r * 1.35, r * 1.35, r * 0.5, 10, { at: [x, y, z - r * 0.1], rot: [Math.PI / 2, 0, 0], color: p.dark, layer: T.METAL });
  g.sphere(r, 8, 6, { at: [x, y, z + r * 0.12], scale: [1, 1, 0.55], color: p.glow, emit: p.e * 0.7, layer: T.FLAT });
  g.sphere(r * 0.42, 6, 4, { at: [x, y, z + r * 0.55], scale: [1, 1, 0.4], color: 0x0c1418, layer: T.FLAT });
}

/** Tapered cylinder between two points (limbs, pistons, cables). */
export function strut(g: Geo, a: [number, number, number], b: [number, number, number], r0: number, r1: number, seg = 6, o: { color?: number; layer?: number; emit?: number; grad?: number } = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz) || 1e-4;
  const pitch = Math.acos(Math.max(-1, Math.min(1, dy / len))), yaw = Math.atan2(dx, dz);
  g.cyl(r1, r0, len, seg, { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rot: [pitch, yaw, 0], ...o });
}
/** Ball joint. */
export function joint(g: Geo, x: number, y: number, z: number, r: number, color: number, layer: number = T.METAL) {
  g.sphere(r, 7, 5, { at: [x, y, z], color, layer });
}

// ---- bevelled box ---------------------------------------------------------------------------
// Local chamfer-box generator (the core Geo.box bevel path currently winds its edge strips
// backwards, which shows as see-through shards). Winding here is verified per triangle.
const _bevelCache = new Map<string, THREE.BufferGeometry>();
function chamferGeo(w: number, h: number, d: number, b: number, fit: boolean): THREE.BufferGeometry {
  const key = `${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}|${b.toFixed(4)}|${fit ? 1 : 0}`;
  const hit = _bevelCache.get(key);
  if (hit) return hit;
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const vid = (cx: number, cy: number, cz: number, axis: number) => ((cx > 0 ? 1 : 0) | (cy > 0 ? 2 : 0) | (cz > 0 ? 4 : 0)) * 3 + axis;
  for (let c = 0; c < 8; c++) {
    const sx = c & 1 ? 1 : -1, sy = c & 2 ? 1 : -1, sz = c & 4 ? 1 : -1;
    const fu = (s: number, half: number, size: number) => (fit ? s * (half - b) / size + 0.5 : 0);
    pos.push(sx * hx, sy * (hy - b), sz * (hz - b)); nor.push(sx, 0, 0);
    uv.push(fu(-sz * sx, hz, d), fu(sy, hy, h));
    pos.push(sx * (hx - b), sy * hy, sz * (hz - b)); nor.push(0, sy, 0);
    uv.push(fu(sx, hx, w), fu(-sz * sy, hz, d));
    pos.push(sx * (hx - b), sy * (hy - b), sz * hz); nor.push(0, 0, sz);
    uv.push(fu(sx * sz, hx, w), fu(sy, hy, h));
  }
  const tri = (a: number, b2: number, c: number) => {
    // orient outward (shape is convex and centred)
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const ux = pos[b2 * 3] - ax, uy = pos[b2 * 3 + 1] - ay, uz = pos[b2 * 3 + 2] - az;
    const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const cx = ax + (ux + vx) / 3, cy = ay + (uy + vy) / 3, cz = az + (uz + vz) / 3;
    if (nx * cx + ny * cy + nz * cz >= 0) idx.push(a, b2, c); else idx.push(a, c, b2);
  };
  const quad = (a: number, b2: number, c: number, d2: number) => { tri(a, b2, c); tri(a, c, d2); };
  for (const s of [-1, 1]) {
    quad(vid(s, -1, -1, 0), vid(s, 1, -1, 0), vid(s, 1, 1, 0), vid(s, -1, 1, 0));
    quad(vid(-1, s, -1, 1), vid(-1, s, 1, 1), vid(1, s, 1, 1), vid(1, s, -1, 1));
    quad(vid(-1, -1, s, 2), vid(1, -1, s, 2), vid(1, 1, s, 2), vid(-1, 1, s, 2));
  }
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) quad(vid(-1, sy, sz, 1), vid(-1, sy, sz, 2), vid(1, sy, sz, 2), vid(1, sy, sz, 1));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) quad(vid(sx, -1, sz, 0), vid(sx, -1, sz, 2), vid(sx, 1, sz, 2), vid(sx, 1, sz, 0));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) quad(vid(sx, sy, -1, 0), vid(sx, sy, -1, 1), vid(sx, sy, 1, 1), vid(sx, sy, 1, 0));
  for (let c = 0; c < 8; c++) tri(c * 3, c * 3 + 1, c * 3 + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  _bevelCache.set(key, g);
  return g;
}
export interface BoxOpts {
  at?: [number, number, number]; rot?: [number, number, number]; color?: number; layer?: number; emit?: number;
  grad?: number; jit?: number; uv?: 'world' | 'fit'; uvScale?: number; bevel?: number;
}
/** Soft-edged box: the workhorse robot primitive. Default bevel scales with the smallest side. */
export function bx(g: Geo, w: number, h: number, d: number, o: BoxOpts = {}) {
  const m = Math.min(w, h, d);
  const b = Math.min(o.bevel ?? m * 0.14, m * 0.49);
  const { bevel: _b, ...rest } = o;
  void _b;
  // slivers are too thin for a chamfer to read: spend 12 triangles, not 44
  if (m < 0.1) { g.box(w, h, d, rest); return; }
  g.add(chamferGeo(w, h, d, b, o.uv === 'fit'), rest);
}

const inverse = new THREE.Quaternion();
const _pv = new THREE.Vector3();
/** After setting obj.rotation, place it so the rotation pivots about (px,py,pz) in parent space, plus an offset. */
export function rotAbout(obj: THREE.Object3D, px: number, py: number, pz: number, ox = 0, oy = 0, oz = 0) {
  _pv.set(px, py, pz).applyEuler(obj.rotation);
  obj.position.set(px - _pv.x + ox, py - _pv.y + oy, pz - _pv.z + oz);
}

/** Vertical offset that keeps a rigid leg (length L, sole half-length f) touching the ground when swung by `th`. */
export const legGround = (L: number, f: number, th: number) => L - (L * Math.cos(th) + f * Math.abs(Math.sin(th)));
