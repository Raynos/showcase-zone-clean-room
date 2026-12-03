import * as THREE from 'three';
import type { CamOccluders } from './camocc';
import { CG, groups, RAY_WORLD, type Physics } from './physics';
import { angleDiff, clamp, damp, dampAngle, lerp, smooth, vnoise, wrapAngle } from './util';

const _v = new THREE.Vector3(), _dir = new THREE.Vector3(), _t = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const _fq = new THREE.Quaternion(), _fe = new THREE.Euler(0, 0, 0, 'YXZ'), _fp = new THREE.Vector3(), _fd = new THREE.Vector3();
const _pv = new THREE.Vector3(), _pl = new THREE.Vector3(), _cf = new THREE.Vector3(), _cr = new THREE.Vector3(), _cu = new THREE.Vector3(), _cd = new THREE.Vector3();
/** radius of the ball swept for camera collision, metres */
const LENS_R = 0.3;
/** under this much free distance behind the hero the third-person lens swings round or rises (cramped) */
const CRAMP = 1.5;
/** how far the hero may walk before a cramped lens that came in short lets go of that distance, metres */
const CRAMP_WALK = 1.5;
/**
 * The share of the picture a wall, a post or a ceiling nearer than the hero may fill before a lens the
 * player is not steering swings or rises away from it (cramped). Measured with `clutter`.
 */
export const CLUTTER = 0.15;
/** how far past the hero a wall still counts: a flat face right behind him is all the picture shows, metres */
const BACKDROP = 1.2;
/** how far past the hero a ceiling, an eave or a canopy over the top of the picture still counts, metres */
const CEILING = 5;
/** the high three-quarter pitch a cramped lens rises to when no side has room */
const HIGH_34 = 0.85;
/** large-target framing: a giant's half-span with its arms out, as a share of its height, and the most it widens the lens, degrees */
const BIG_REACH = 0.42, BIG_FOV = 14;
/** how far under the lens the drawn world must also be clear, metres (the bottom edge of the picture) */
const DROP = 0.9;

/** The player's camera setting. Switched only through `setView` (systems/view.ts). */
export type View = 'third' | 'first';
/** First person: near plane, the ball kept clear of walls around the eye, pitch limits (up, down). */
const FP_NEAR = 0.05, FP_R = 0.13, FP_UP = -1.3, FP_DOWN = 1.38;
/** how far the eyes move forward and down at a full nod (and back at a full look up), metres */
const FP_NECK = { fwd: 0.2, down: 0.07, back: 0.05 };
/** what the eye collides with: everything the capsule does, so the lens never goes where the body cannot */
const RAY_EYE = groups(0xffff, CG.WORLD | CG.PROP | CG.NOCAM);
/** Vertical field of view in first person, before the player's offset. Chosen by looking (docs/UI-ENGINE-PLAN.md U4). */
export const FP_FOV = { portrait: 72, landscape: 50 };
/**
 * Shooter stance in third person (docs/UI-ENGINE-PLAN.md U5): hip fire is over the shoulder. The pivot
 * sits at head height and out over the right shoulder, `dist` behind it, looking straight down the aim,
 * so the crosshair at screen centre is the aim and the hero stands to one side with the head level with
 * it. How far out the pivot goes is worked out each frame from the lens's distance and field of view,
 * so the hero's head sits `frac` of the half-width from the centre whatever the pitch or a wall pulling
 * the lens in, and the near shoulder and weapon arm stay `clear` of it. Portrait is narrow: the hero
 * sits farther out, back, head and weapon arm from the waist up. Aiming down sights always goes to the
 * eyes (`adsEye`, the owner's ruling): there is no tighter aimed shoulder camera.
 */
export const SHOULDER = {
  portrait: { frac: 0.6, dist: 2.6, lift: 0.72, clear: 0.12 },
  landscape: { frac: 0.34, dist: 2.9, lift: 0.8, clear: 0.12 },
};
/** half the width of the hero's shoulders and weapon arm, seen from behind, metres */
const HERO_HALF = 0.32;
/** Shooter pitch limits (up, down): flyers are shot from below. */
const SH_UP = -1.0, SH_DOWN = 1.15;

/** What the view system hands the camera each frame in first person (systems/view.ts builds it). */
export interface FirstPersonFeed {
  /** the hero's feet */
  base: THREE.Vector3;
  /** where the eyes should be relative to `base`, with the gentler treatments already applied */
  off: THREE.Vector3;
  /** how fast the lens follows `off` across and up (per second); a slow vertical rate filters the gait out */
  hRate: number; vRate: number;
  /** extra drop of the lens (m), roll of the view and nod (rad, + looks down) */
  dip: number; roll: number; tilt: number;
  /** a point inside the hero's capsule at about eye height: the collision sweep starts here */
  anchor: THREE.Vector3;
  /** a ride's heading to drift the view toward when the player is not steering, or null */
  heading: number | null;
}

export interface CineShot {
  /** camera position and look-at, both evaluated every frame */
  pos: (t: number) => THREE.Vector3;
  look: (t: number) => THREE.Vector3;
  fov?: number;
  /** false: no cinematic bars (trailer mode, systems/trailer.ts) */
  letterbox?: boolean;
}

/**
 * Third-person action camera: orbit with collision, gentle follow assist, trauma shake,
 * recoil kicks, FOV punches, and a cinematic override for cutscenes / dialogue.
 */
export class CameraRig {
  cam: THREE.PerspectiveCamera;
  yaw = 0; pitch = 0.2;
  dist = 6.6; private distCur = 6.6; private distWant = 6.6;
  /** zoom multiplier from pinch / wheel */
  zoom = 1;
  target = new THREE.Vector3();
  private smoothT = new THREE.Vector3();
  private inited = false;
  /** 0..1, decays; shake amplitude = trauma^2 */
  trauma = 0;
  private kickPitch = 0; private kickYaw = 0;
  private fovPunch = 0; private fovExtra = 0;
  baseFov = 62;
  /** seconds since the player last steered the camera */
  private idleLook = 9;
  private time = 0;
  cine: CineShot | null = null;
  private cineT = 0; private cineBlend = 0;
  private cinePos = new THREE.Vector3(); private cineLook = new THREE.Vector3();
  /** look-at offset height above the target point */
  lift = 0.55;
  /** shoulder offset to the right, metres */
  shoulder = 0;
  autoFollow = true;
  /** true when the last manual look happened this frame */
  steering = false;
  /**
   * Movement latch. While the camera turns itself through a large angle (swinging behind a fleeing
   * player, coming back round to a fight) a held stick keeps its world direction, so the hero does
   * not curl round with the lens. `anchor` is where the thumb was when the turn began (as the
   * camera-relative heading it asks for, 0 = away from the lens, positive to the left), and
   * `moveOff` is how far the frame has been turned against the camera for a thumb resting there.
   * Either side of the anchor the correction fades out, reaching nothing where the thumb crosses
   * the stick's horizontal, so steering left and right always turns the hero left and right and
   * the plain camera-relative stick is never more than a quarter turn of the thumb away.
   */
  private moveOff = 0; private anchor: number | null = null; private effOff = 0;
  private stickPsi: number | null = null; private latchU = 0;
  /** yaw the move stick is read against */
  get moveYaw() { return this.yaw + this.effOff; }
  /** true while coming round to a target from far off-screen */
  private reframe = false;
  /** Lateral separation in melee, in fractions of the half-width at the hero. */
  private meleeFrame = 0;
  /** large-target framing: weight, and the solved pivot lift, pitch, pull-back and field of view */
  private bigK = 0; private bigLift = 0; private bigPitch = 0; private bigDist = 1; private bigFov = 0;
  /** how far back the lens could go from the pivot along the orbit line, measured while a large target is framed */
  private bigRoom = Infinity;
  /** how much of the picture a cutscene owns right now, 0..1 */
  get cineAmount() { return this.cineBlend; }

  // ---- first person
  /** the view the player asked for; set it through setView (systems/view.ts), never directly */
  view: View = 'third';
  /** 0..1 blend from the orbit to the eyes, eased over a quarter second when the view switches */
  private fpK = 0;
  /** degrees added to the first-person field of view (Settings) */
  fpFovOffset = 0;
  /** the player's screen-shake scale (Settings, 0 none), and the share of it the eyes take (systems/view.ts: less for reduced motion) */
  shakeScale = 1; fpShake = 1;
  private fpFov = FP_FOV.portrait;
  private fpOff = new THREE.Vector3(); private fpBaseY = 0; private fpInit = false;
  private fpDip = 0; private fpRoll = 0; private fpTilt = 0;
  /** where the eye lens is this frame (after collision), world space */
  readonly eye = new THREE.Vector3();
  /** 1 when the picture is taken from the hero's eyes (first person, no cutscene), 0 when not */
  get eyeAmount() { return this.fpK * (1 - this.cineBlend); }
  get fp() { return this.view === 'first'; }

  // ---- shooter stance (systems/stance.ts sets it; systems/shooter.ts feeds the aim)
  /** combat stance; set through setStance in systems/stance.ts, never directly */
  stance: 'melee' | 'shooter' = 'melee';
  /** 0..1 aimed down sights, fed every frame by the shooter */
  ads = 0;
  /**
   * Aimed down sights in third person: the lens goes to the eyes and the weapon's sights (systems/
   * viewmodel.ts), and back over the shoulder on release. Fed by the shooter with `aimDist`, how far
   * off the thing under the crosshair is: through the blend the lens keeps looking at that point, and
   * the aim is turned so the destination lens looks at it too, so the crosshair does not jump.
   */
  adsEye = false; aimDist = 30;
  private adsFpWas = false; private lock: 'in' | 'out' | null = null; private lockSet = false;
  private readonly lockP = new THREE.Vector3();
  /** true while the lens is travelling between the shoulder and the eyes for an aim */
  get aimBlend() { return this.lock !== null; }
  /** degrees of field of view a gun takes off aimed (unused since aiming goes to the eyes), and the eyes' zoom factor (1 none, 0.36 a scope) */
  adsFov = 14; adsZoom = 0.75;
  /** which shoulder the lens sits over: 1 right, -1 left (left-handed setting) */
  side = 1;
  /** 0..1 blend from the orbit to the over-the-shoulder rig */
  private shK = 0;
  private shPitchT = 0;
  private shoulderCfg = SHOULDER.portrait;
  /** 0..1 how much of the shooter rig is in use this frame (third person only) */
  get shoulderAmount() { return this.shK * (1 - this.fpK); }
  /** Change stance. Only systems/stance.ts calls this. */
  setStance(s: 'melee' | 'shooter') {
    if (s === this.stance) return;
    this.stance = s;
    this.anchor = null; this.moveOff = 0; this.effOff = 0; this.reframe = false;
    // the orbit looks down at the hero; a gun looks along the ground: ease the pitch level once
    if (s === 'shooter') this.shPitchT = 0.45;
  }
  /**
   * True when a point is in front of the view, near enough to aim a melee move at. Always true in
   * third person, where the hero turns to its target on its own.
   */
  inView(p: { x: number; z: number }, cone = 0.75) {
    if (this.view !== 'first') return true;
    const pos = this.cam.position;
    return Math.abs(angleDiff(this.yaw + Math.PI, Math.atan2(p.x - pos.x, p.z - pos.z))) < cone;
  }

  /** the drawn solid world (roofs, eaves, arches) the lens may not pass through; colliders alone miss it (core/camocc.ts) */
  occ: CamOccluders | null = null;

  constructor(cam: THREE.PerspectiveCamera, private physics: Physics) { this.cam = cam; }

  /**
   * How far the lens may go from `o` along `d`, up to `len`: the nearer of the world colliders and the
   * drawn solid world. Null when the way is clear.
   */
  private room(o: THREE.Vector3, d: THREE.Vector3, len: number, r: number): number | null {
    const a = this.physics.spherecast(o, d, len, r, RAY_WORLD), b = this.occ ? this.occ.sweep(o, d, len, r) : null;
    return a === null ? b : b === null ? a : Math.min(a, b);
  }

  setAspect(aspect: number) {
    this.cam.aspect = aspect;
    const portrait = aspect < 1;
    this.baseFov = portrait ? 64 : 52;
    this.fpFov = portrait ? FP_FOV.portrait : FP_FOV.landscape;
    this.dist = portrait ? 5.9 : 5.6;
    this.lift = portrait ? 0.9 : 0.45;
    this.shoulderCfg = portrait ? SHOULDER.portrait : SHOULDER.landscape;
    this.cam.updateProjectionMatrix();
  }
  /** The first-person field of view for the current orientation, with the player's offset. */
  get fpFovNow() { return this.fpFov + this.fpFovOffset; }

  shake(amount: number) { this.trauma = Math.min(1, this.trauma + amount); }
  kick(pitch: number, yaw = 0) { this.kickPitch += pitch; this.kickYaw += yaw; }
  punch(fov: number) { this.fovPunch += fov; }
  /** Snap behind a heading immediately (in first person: look along it). */
  snap(yaw: number, pitch = 0.2) { this.yaw = yaw; this.pitch = pitch; this.inited = false; this.fpInit = false; }
  /**
   * Change view. Only systems/view.ts calls this. `instant` skips the quarter-second blend (a load,
   * a cutscene that owns the picture anyway).
   */
  setView(v: View, instant = false) {
    if (v === this.view && !instant) return;
    this.view = v;
    // the orbit looks down at the hero; the eyes look a little higher for the same aim
    this.pitch = v === 'first' ? clamp(this.pitch - 0.1, FP_UP, FP_DOWN) : clamp(this.pitch + 0.1, -0.62, 1.25);
    this.anchor = null; this.moveOff = 0; this.effOff = 0; this.reframe = false;
    this.inited = false; this.fpInit = false;
    if (instant) this.fpK = v === 'first' ? 1 : 0;
  }

  /** `cut`: take the picture at once instead of blending from the current camera */
  startCine(shot: CineShot, cut = false) { this.cine = shot; this.cineT = 0; if (cut) this.cineBlend = 1; }
  endCine() { this.cine = null; }

  /** forward vector on the ground plane for camera-relative movement */
  forward(out: THREE.Vector3) { const y = this.yaw + this.effOff; return out.set(-Math.sin(y), 0, -Math.cos(y)); }
  /** where the lens points on the ground plane (differs from `forward` only while the stick is latched) */
  viewForward(out: THREE.Vector3) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }

  /** Where the move stick points this frame (x right, y forward). Call before anything reads `forward`. */
  setStick(x: number, y: number) {
    if (Math.hypot(x, y) < 0.1) { this.stickPsi = null; this.anchor = null; this.moveOff = 0; this.effOff = 0; return; }
    const psi = (this.stickPsi = Math.atan2(-x, y));
    this.effOff = this.anchor === null ? 0 : this.latchOffset(psi);
  }
  private latchOffset(psi: number): number {
    const a0 = this.anchor!, H = Math.PI / 2, W = 0.6;
    // either side of the anchor, the stick angle at which the mapping is plain camera-relative again
    let lo: number, hi: number;
    if (Math.abs(a0) <= H) { hi = Math.max(H, a0 + W); lo = Math.min(-H, a0 - W); }
    else if (a0 > 0) { lo = Math.min(H, a0 - W); hi = Math.max(3 * H, a0 + W); }
    else { hi = Math.max(-H, a0 + W); lo = Math.min(-3 * H, a0 - W); }
    const p = a0 + angleDiff(a0, psi);
    if (p >= hi || p <= lo) { this.anchor = null; this.moveOff = 0; this.latchU = 0; return 0; }
    const m = p >= a0 ? hi : lo, u = (this.latchU = (p - a0) / (m - a0));
    const held = wrapAngle(a0 + this.moveOff);
    return wrapAngle(held + angleDiff(held, wrapAngle(m)) * u - psi);
  }

  /**
   * Third person in a tight spot (a wall, a stall, a post or a crate stack right behind the hero, under
   * CRAMP of free distance for a moment): the lens would sit on the hero's head. Rather, it swings round the
   * obstacle to the nearest side with room, or where no side has room rises to a high three-quarter view;
   * the hero's upper body dissolves near the lens as before (game.ts). The same when the lens has room but a
   * wall, a post or a ceiling beside the line fills a good share of the picture (CLUTTER): a container bank
   * along the hero, a door pillar, the ceiling of an open shop front. Every way out is scored by the room it
   * leaves and the wall it shows from where its lens would stand, and the best clearly better one is taken.
   * With a target framed only the nearer turns are tried, so the target stays in the picture. Only while the
   * player is not steering the camera; never in a cutscene, over the shoulder or in first person.
   */
  private crampT = 0;
  /** where a cramped lens is going (yaw and pitch), held for a moment so an edge it brushes on the way does not undo it */
  private crampYaw = 0; private crampPitch = 0; private crampHold = 0;
  /** after a swing, how long the follow assist leaves the yaw alone, so walking on does not turn the lens straight back into the wall */
  private crampRest = 0;
  /**
   * A cramped lens may also come in short of the wall line, past a pillar or a door post that stood right beside
   * it: the distance it keeps to, and where the hero was when it was set. It holds until the player steers or
   * the hero walks on (CRAMP_WALK), then eases back out.
   */
  private crampDist = 0; private readonly crampAt = new THREE.Vector3();
  /** how much of the picture is wall right now (clutter), measured a few times a second */
  private clutNow = 0; private clutT = 0;
  private cramped(pivot: THREE.Vector3, focus: THREE.Vector3, free: number, aim: boolean, sh: number, dt: number) {
    if (this.cine || sh > 0.05 || this.fpK > 0.05 || this.idleLook < 0.8 || this.distWant < CRAMP + 0.3) { this.crampT = 0; this.crampHold = 0; this.crampRest = 0; this.crampDist = 0; return; }
    if (this.crampDist > 0 && this.crampAt.distanceTo(focus) > CRAMP_WALK) this.crampDist = 0;
    this.crampHold -= dt; this.crampRest -= dt;
    if (this.crampHold > 0) {
      this.autoYaw(this.crampYaw, 2.4, dt, true);
      if (!aim) this.pitch = damp(this.pitch, this.crampPitch, 2.2, dt);
      return;
    }
    this.crampT = free < CRAMP || this.clutNow > CLUTTER ? this.crampT + dt : 0;
    if (this.crampT < 0.3) return;
    this.crampT = 0;
    // lower is better: a lens with no room is worse than any with room; then the share of wall in its picture,
    // and a little for room given up and for the size of the turn
    const score = (yaw: number, pitch: number, cap = Infinity) => {
      const d = Math.min(cap, this.probe(pivot, focus, yaw, pitch));
      if (d < CRAMP) return 2 - d / CRAMP;
      _pl.copy(pivot).addScaledVector(_pv, d);
      return 0.9 * this.clutter(_pl, pivot, 4, 6) + 0.1 * (1 - d / this.distWant);
    };
    const now = score(this.yaw, this.pitch, this.crampDist || Infinity);
    let best = now, bestYaw = this.yaw, bestPitch = this.pitch, bestDist = 0;
    // in closer on the same line, past whatever stands beside the lens
    for (const k of [0.65, 0.45]) {
      const cap = Math.max(CRAMP + 0.5, this.distWant * k);
      if (this.crampDist && cap >= this.crampDist) continue;
      const s = score(this.yaw, this.pitch, cap) + 0.06;
      if (s < best - 0.05) { best = s; bestDist = cap; }
    }
    const turns = aim ? [0.45, -0.45, 0.9, -0.9] : [0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 2.18, -2.18, Math.PI];
    for (const a of turns) {
      const s = score(this.yaw + a, this.pitch) + 0.04 * Math.abs(a);
      // (a little extra turn past the edge, so the line clears it)
      if (s < best - 0.05) { best = s; bestYaw = this.yaw + a + Math.sign(a) * 0.15; bestPitch = this.pitch; bestDist = 0; }
    }
    if (!aim) for (const a of [0, 0.45, -0.45]) {
      const s = score(this.yaw + a, HIGH_34) + 0.06 + 0.04 * Math.abs(a);
      if (s < best - 0.05) { best = s; bestYaw = this.yaw + a; bestPitch = HIGH_34; bestDist = 0; }
    }
    if (best >= now) return;
    if (bestDist) { this.crampDist = bestDist; this.crampAt.copy(focus); return; }
    this.crampYaw = bestYaw; this.crampPitch = bestPitch; this.crampHold = 1.4; this.crampRest = 3; this.crampDist = 0;
  }

  /**
   * How far the lens may go from the pivot at this yaw and pitch (leaves the direction in _pv): the ball's sweep
   * against the colliders and the drawn world, then the line from the hero's body to that lens, which a rail or
   * a counter at the hero's chest can cut short even where the pivot above it sees past.
   */
  private probe(pivot: THREE.Vector3, focus: THREE.Vector3, yaw: number, pitch: number): number {
    const c = Math.cos(pitch);
    _pv.set(Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c);
    const s = this.physics.spherecast(pivot, _pv, this.distWant, LENS_R, RAY_WORLD);
    // (a pivot already touching something sweeps nothing: a thin ray instead, as the orbit does)
    let d = s === null ? this.distWant : s > 0.02 ? s : (this.physics.raycast(pivot, _pv, this.distWant, RAY_WORLD)?.dist ?? this.distWant) - 0.35;
    const o = this.occ ? this.occ.sweep(pivot, _pv, this.distWant, LENS_R) : null;
    if (o !== null) d = Math.min(d, o);
    _pl.copy(pivot).addScaledVector(_pv, Math.max(0, d)).sub(focus);
    const L = _pl.length();
    if (L > 0.1) {
      _pl.multiplyScalar(1 / L);
      const t = this.room(focus, _pl, L, 0.1);
      if (t !== null && t < L) d *= Math.max(0, t - 0.04) / L;
    }
    return d;
  }

  /**
   * How much of the picture is wall: the share of a grid of sight lines through the frame, from `lens` toward
   * `at`, that meet a wall, a post or a ceiling before the depth of the hero (in full), just past him
   * (BACKDROP) or, for a ceiling or a canopy over the top of the frame, well past him (CEILING; both at three
   * quarters). The ground and floors are the picture, not in front of it, and do not count; the drawn solid
   * world counts as well as the colliders.
   */
  clutter(lens: THREE.Vector3, at: THREE.Vector3, cols = 5, rows = 7): number {
    _cf.subVectors(at, lens);
    const D = _cf.length();
    if (D < 0.7) return 1;
    _cf.multiplyScalar(1 / D);
    _cr.crossVectors(_cf, _up);
    if (_cr.lengthSq() < 1e-6) _cr.set(1, 0, 0);
    _cr.normalize();
    _cu.crossVectors(_cr, _cf);
    const tv = Math.tan((this.baseFov * Math.PI) / 360) * 0.92, th = tv * this.cam.aspect, depth = D - 0.6;
    let hit = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      _cd.copy(_cf).addScaledVector(_cr, ((i + 0.5) / cols * 2 - 1) * th).addScaledVector(_cu, ((j + 0.5) / rows * 2 - 1) * tv);
      const k = _cd.length(), near = depth * k, back = (depth + BACKDROP) * k, len = (depth + CEILING) * k;
      _cd.normalize();
      const h = this.physics.raycast(lens, _cd, len, RAY_WORLD);
      let d = h && h.normal.y < 0.7 ? h.dist : null, lid = !!h && h.normal.y < -0.5;
      if (this.occ) { const o = this.occ.wall(lens, _cd, h ? h.dist : len); if (o !== null && (d === null || o < d)) { d = o; lid = this.occ.ceiling; } }
      // in front of the hero it hides the picture; a wall right behind him is all the picture shows; a ceiling
      // or a canopy over the lens is a lid on the picture however far past him it runs
      if (d !== null) hit += d < near ? 1 : d < back || lid ? 0.75 : 0;
    }
    return hit / (rows * cols);
  }

  /** Turn toward a yaw by itself; with `latch`, a held stick keeps its world direction through the turn. */
  private autoYaw(want: number, rate: number, dt: number, latch: boolean) {
    const before = this.yaw;
    this.yaw = dampAngle(this.yaw, want, rate, dt);
    if (!latch || this.stickPsi === null) return;
    if (this.anchor === null) { this.anchor = this.stickPsi; this.moveOff = 0; this.latchU = 0; }
    this.moveOff = clamp(this.moveOff - (this.yaw - before) / Math.max(0.25, 1 - this.latchU), -4.5, 4.5);
  }

  /**
   * Large-target framing. Finds the camera height and tilt that put the hero's feet low in the
   * picture and the top of the target under the boss bar, pulling back and widening only as far
   * as that needs. Writes bigLift / bigPitch / bigDist / bigFov and returns how badly the plain
   * camera would have cut the target off (0 = it fits, 1 = well out of frame).
   */
  private solveBig(feetY: number, topY: number, gap: number, dist: number, fovDeg: number, room = Infinity): number {
    const H = Math.max(0.5, topY - feetY);
    const TOP = 0.56, FEET = 0.6, HMIN = 0.55;
    // a giant's reach: its arms out to the sides span most of its height, and a narrow portrait frame must hold them
    const halfW = BIG_REACH * H, aspect = this.cam.aspect;
    // how far out of frame the top is with the camera as it stands
    // Judge the ordinary orbit. Measuring a shot that already framed the boss unwinds the
    // framing every time the boss fits and makes the composition breathe in and out.
    const neutral = Math.max(0.16, this.pitch);
    const h0 = this.lift + 1 + dist * Math.sin(neutral), D0 = Math.max(1, dist * Math.cos(neutral));
    const T0 = Math.tan(fovDeg * Math.PI / 360);
    const top0 = Math.tan(Math.atan2(H - h0, D0 + gap) + neutral) / T0;
    const need = smooth(0.5, 0.85, top0);
    const pull = clamp(H / dist - 0.45, 0.4, 2.5);
    let h = HMIN, look = 0, s = 0, depth = dist;
    for (s = 0; s <= 1.001; s += 0.2) {
      // pulled back only as far as the walls behind leave room (the lens would stop there anyway); past that
      // the lens widens instead
      const D = depth = Math.min(dist * (1 + pull * s), Math.max(dist, room)), T = Math.tan((fovDeg + BIG_FOV * s) * Math.PI / 360);
      const span = Math.atan(TOP * T) + Math.atan(FEET * T);
      const f = (hh: number) => Math.atan2(H - hh, D + gap) + Math.atan2(hh, D);
      const wide = halfW / (D + gap) <= 0.94 * T * aspect || s > 0.999;
      h = HMIN;
      if (f(HMIN) <= span && wide) {
        // raising the camera opens the angle between feet and top: find the height that just fits both
        let lo = HMIN, hi = Math.min(4.5, H);
        if (f(hi) < span) h = hi;
        else { for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (f(m) < span) lo = m; else hi = m; } h = (lo + hi) / 2; }
        look = Math.atan2(H - h, D + gap) - Math.atan(TOP * T);
        break;
      }
      // does not fit even from the floor: keep the top in and let the feet go
      look = Math.atan2(H - h, D + gap) - Math.atan(TOP * T);
    }
    s = Math.min(1, s);
    this.bigFov = BIG_FOV * s;
    this.bigPitch = clamp(-look, -0.62, 0.6);
    this.bigDist = depth / (dist * Math.cos(this.bigPitch));
    this.bigLift = h - dist * this.bigDist * Math.sin(this.bigPitch) - 1;
    return need;
  }

  update(dt: number, focus: THREE.Vector3, opts: {
    lookX: number; lookY: number; zoom: number; moveHeading: number | null; speed: number;
    /** feet of the target to keep framed: pass it only while the player is engaged with it */
    aimTarget?: THREE.Vector3 | null;
    /** height of that target's top above its feet; tall ones get the large-target framing */
    aimHeight?: number;
    meleeDuel?: boolean;
    /** 0..1: the player is running from the fight, so swing behind the direction of travel */
    flee?: number;
    /** a finger or key is holding the move input, so a large automatic turn may latch its direction */
    latch?: boolean;
    fovExtra?: number; distMul?: number;
    /** first person: where the eyes are and how the lens treats them (systems/view.ts) */
    fp?: FirstPersonFeed | null;
  }) {
    this.time += dt;
    const adsFp = this.adsEye && this.view === 'third' && this.stance === 'shooter' && !this.cine;
    if (adsFp !== this.adsFpWas) {
      this.adsFpWas = adsFp;
      // aiming in or out from third person: hold the point under the crosshair for the blend
      if (this.view === 'third' && this.inited) {
        _v.set(0, 0, -1).applyQuaternion(this.cam.quaternion);
        this.lockP.copy(this.cam.position).addScaledVector(_v, clamp(this.aimDist, 1.5, 200));
        this.lock = adsFp ? 'in' : 'out'; this.lockSet = false;
      }
    }
    const first = (this.view === 'first' || adsFp) && !!opts.fp;
    const rate = adsFp || this.lock ? 15 : 11;
    this.fpK = first ? (this.fpK > 0.995 ? 1 : damp(this.fpK, 1, rate, dt)) : this.fpK < 0.005 ? 0 : damp(this.fpK, 0, rate, dt);
    const shooter = this.stance === 'shooter';
    this.shK = shooter ? (this.shK > 0.995 ? 1 : damp(this.shK, 1, 9, dt)) : this.shK < 0.005 ? 0 : damp(this.shK, 0, 9, dt);
    this.steering = Math.abs(opts.lookX) + Math.abs(opts.lookY) > 0.0005;
    if (this.steering) this.idleLook = 0; else this.idleLook += dt;
    this.yaw += opts.lookX;
    this.pitch = first ? clamp(this.pitch - opts.lookY, FP_UP, FP_DOWN) : shooter ? clamp(this.pitch - opts.lookY, SH_UP, SH_DOWN) : clamp(this.pitch - opts.lookY, -0.62, 1.25);
    if (!first && !shooter) this.zoom = clamp(this.zoom + opts.zoom, 0.55, 1.7);
    // a gun is carried level: coming into the stance, a pitch that looked down at the hero eases up once
    if (this.shPitchT > 0) { this.shPitchT -= dt; if (shooter && !this.steering) this.pitch = damp(this.pitch, Math.min(this.pitch, 0.05), 7, dt); }
    // first person on a ride: the view drifts round to the heading once the player stops steering
    if (first && opts.fp!.heading !== null && this.autoFollow && this.idleLook > 0.7 && opts.speed > 1.5) {
      this.yaw = dampAngle(this.yaw, opts.fp!.heading + Math.PI, 1.5 * Math.min(1, opts.speed / 6), dt);
    }

    // first person and the shooter stance never turn the view by themselves: no target framing, no
    // swing behind a retreat, no follow assist. The crosshair is the player's alone.
    const own = first || shooter;
    const aim = own ? null : opts.aimTarget ?? null, flee = aim || own ? 0 : opts.flee ?? 0;
    const moving = !own && opts.moveHeading !== null && opts.speed > 1.5;
    // A latched turn is only for a thumb pulled back toward the lens: that is the one case plain
    // camera-relative control cannot follow (the heading would chase the camera for ever), and it
    // keeps the upper half of the stick meaning exactly what it always has.
    const latch = !!opts.latch && this.stickPsi !== null && (this.anchor !== null || Math.abs(this.stickPsi) > 1.75);
    if (flee > 0 && latch && this.autoFollow && this.idleLook > 0.5 && moving) {
      // running from a fight toward the camera: come all the way round behind the direction of travel
      this.autoYaw(opts.moveHeading! + Math.PI, 3.6 * flee, dt, true);
      this.pitch = damp(this.pitch, 0.2, 0.5, dt);
    } else if (this.autoFollow && this.idleLook > 1.1 && moving) {
      // follow assist: after a moment without steering, drift behind the direction of travel.
      // Not while a target is framed: the two pulled the yaw opposite ways. Not for a moment after a cramped
      // lens has swung clear of a wall either, or it would walk straight back into it.
      if (!aim && this.crampRest <= 0) {
        const want = opts.moveHeading! + Math.PI; // camera sits behind the heading
        const d = angleDiff(this.yaw, want);
        // do not fight the player when they run toward the camera
        if (Math.abs(d) < 2.5) this.yaw = dampAngle(this.yaw, want, 0.9 * Math.min(1, opts.speed / 6), dt);
      }
      if (this.bigK < 0.05) this.pitch = damp(this.pitch, 0.2, 0.5, dt);
    }
    // soft target framing: nudge yaw so the engaged target stays on screen
    if (aim && this.idleLook > 0.8) {
      const want = Math.atan2(focus.x - aim.x, focus.z - aim.z);
      const d = Math.abs(angleDiff(this.yaw, want));
      // a tall target must stay inside a narrow portrait frame; a small one may wander before the camera follows
      const dead = lerp(0.45, 0.14, this.bigK);
      if (d > 1.2) this.reframe = true; else if (d < dead) this.reframe = false;
      if (d > dead) this.autoYaw(want, this.reframe ? 3.4 : 1.6, dt, this.reframe && latch);
    } else if (!aim) this.reframe = false;

    // large-target framing
    const cfg = this.shoulderCfg, sh = this.shK;
    const baseDist = lerp(this.dist * this.zoom * (opts.distMul ?? 1), cfg.dist, sh);
    let big = 0;
    if (aim && opts.aimHeight && opts.aimHeight > 2.4 && !this.cine) {
      const gap = Math.hypot(aim.x - focus.x, aim.z - focus.z);
      const need = this.solveBig(focus.y - 1, aim.y + opts.aimHeight, gap, baseDist, this.baseFov + (opts.fovExtra ?? 0), this.bigRoom);
      big = smooth(2.4, 3.4, opts.aimHeight) * Math.max(need, this.bigK > 0.5 ? 0.6 : 0);
    }
    this.bigK = damp(this.bigK, big, big > this.bigK ? 2.2 : 1.4, dt);
    if (this.bigK > 0.01 && big > 0 && this.idleLook > 0.8) this.pitch = damp(this.pitch, this.bigPitch, 2.6 * this.bigK, dt);

    // smoothed pivot
    _t.copy(focus);
    if (!this.inited) { this.smoothT.copy(_t); this.inited = true; this.distCur = this.dist * this.zoom; }
    this.smoothT.x = damp(this.smoothT.x, _t.x, 18, dt);
    this.smoothT.z = damp(this.smoothT.z, _t.z, 18, dt);
    this.smoothT.y = damp(this.smoothT.y, _t.y, 9, dt);
    // Following a fast corner or a teleport can leave the smoothed pivot behind masonry.
    // Keep the start of the lens sweep on the same side of the obstacle as the body.
    _v.subVectors(this.smoothT,focus);
    const lag=_v.length();
    if(lag>0.24 && (lag>6 || this.room(focus,_v.divideScalar(lag),lag,0.10)!==null)) this.smoothT.copy(focus);
    const pivot = this.target.copy(this.smoothT);
    const liftNow = lerp(lerp(this.lift, this.bigLift, this.bigK), cfg.lift, sh);
    if (liftNow > 0) {
      // the pivot rises from inside the hero: under a low eave, an awning or an arch it stops below it
      const up = this.room(pivot, _up, liftNow + LENS_R, LENS_R * 0.8);
      pivot.y += up === null ? liftNow : Math.max(0, Math.min(liftNow, up - LENS_R * 0.5));
    } else pivot.y += liftNow;
    // Move the pivot and lens together. At sword range parallax keeps the
    // opponent near the reticle and Rook to one side of its attacking limb.
    let separation = 0;
    if (opts.meleeDuel && aim && !this.cine) {
      const gap = Math.hypot(aim.x - focus.x, aim.z - focus.z);
      const bearing = Math.atan2(focus.x - aim.x, focus.z - aim.z);
      const inFront = 1 - smooth(0.38, 1.05, Math.abs(angleDiff(this.yaw, bearing)));
      separation = inFront * (1 - smooth(14, 22, gap)) * (1 - this.bigK) * (this.cam.aspect < 1 ? 0.21 : 0.36);
    }
    this.meleeFrame = damp(this.meleeFrame, separation, separation > this.meleeFrame ? 3.6 : 5.2, dt);
    if (sh > 0.001 || this.meleeFrame > 0.001) {
      const tanH = Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.aspect;
      const depth = Math.max(0.6, this.distCur) * tanH;
      const shoulderOffset = Math.max(cfg.frac * depth, HERO_HALF + cfg.clear * depth);
      const meleeOffset = Math.min(1.05, depth * this.meleeFrame) * (1 - this.fpK);
      const off = this.side * lerp(meleeOffset, shoulderOffset, sh);
      _v.set(Math.cos(this.yaw) * Math.sign(off), 0, -Math.sin(this.yaw) * Math.sign(off));
      const m = Math.abs(off);
      const room = this.room(pivot, _v, m, LENS_R * 0.8);
      pivot.addScaledVector(_v, room === null ? m : Math.max(0, room - 0.02));
    }

    // orbit offset
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    _dir.set(Math.sin(this.yaw) * cp, sp, Math.cos(this.yaw) * cp);
    this.distWant = baseDist * lerp(1, this.bigDist, this.bigK) * lerp(1, 0.86, clamp(-this.pitch / 0.6, 0, 1)*(1-this.bigK));
    // collision: sweep a ball the size of the lens from the pivot against the colliders and the drawn
    // solid world (roofs, eaves, arches carry no collider); pull in fast, ease back out slowly
    let maxD = this.distWant;
    const sweep = this.physics.spherecast(pivot, _dir, this.distWant, LENS_R, RAY_WORLD);
    if (sweep !== null) {
      if (sweep > 0.02) maxD = sweep;
      else {
        // the pivot itself is touching something (a low ceiling, a wall at the hero's shoulder): thin ray instead
        const hit = this.physics.raycast(pivot, _dir, this.distWant + 0.4, RAY_WORLD);
        if (hit) maxD = hit.dist - 0.35;
      }
    }
    let drawn = this.occ ? this.occ.sweep(pivot, _dir, this.distWant, LENS_R) : null;
    if (drawn !== null) maxD = Math.min(maxD, drawn - 0.05);
    if (this.occ) {
      // the bottom of the picture: an eave or a stall roof just under a lens that looks down over it
      // would fill the lower third, so the line to a point under the lens must be clear as well
      _v.copy(_dir).multiplyScalar(this.distWant); _v.y -= DROP;
      const len = _v.length(); _v.multiplyScalar(1 / len);
      const low = this.occ.sweep(pivot, _v, len, LENS_R * 0.6);
      if (low !== null) { const d = (low / len) * this.distWant; maxD = Math.min(maxD, d - 0.05); drawn = Math.min(drawn ?? d, d); }
    }
    // right down to the pivot if it must: the hero dissolves near the lens, a wall would not
    if (sweep !== null || drawn !== null) maxD = clamp(maxD, 0.08, this.distWant);
    const blocked = maxD < this.distWant - 0.05;
    // framing a giant: how far back the lens could go along this line, for the next frame's solve
    if (this.bigK > 0.01 || big > 0) { const r = this.room(pivot, _dir, 40, LENS_R); this.bigRoom = r === null ? Infinity : r * cp; }
    // a cramped lens that came in past a post keeps to that distance, eased (cramped). Otherwise in at once
    // (a wall is never seen through); out again over about a second, so a post or an edge the line brushes
    // past does not pump the lens in and out
    if (this.crampDist > 0 && this.crampDist < maxD) { maxD = this.crampDist; this.distCur = damp(this.distCur, maxD, maxD < this.distCur ? 3 : 2.2, dt); }
    else if (maxD < this.distCur) this.distCur = blocked ? maxD : damp(this.distCur,maxD,40,dt);
    else this.distCur = damp(this.distCur, maxD, maxD - this.distCur > 1.5 ? 3 : 2.2, dt);
    const cam = this.cam;
    cam.position.copy(pivot).addScaledVector(_dir, this.distCur);
    if (Math.abs(this.shoulder) > 0.01) {
      // the shoulder offset is collided too, so the lens never slides sideways into a wall
      const sg = Math.sign(this.shoulder);
      _v.set(Math.cos(this.yaw) * sg, 0, -Math.sin(this.yaw) * sg);
      const room = this.room(cam.position, _v, Math.abs(this.shoulder), LENS_R * 0.8);
      cam.position.addScaledVector(_v, room === null ? Math.abs(this.shoulder) : Math.max(0, room - 0.02));
    }

    // The elevated or offset pivot can see past a stall post while the post still
    // cuts across the player's body. Clip the proposed lens from the torso as well.
    let free = maxD;
    if (this.fpK < 1 && !this.cine) {
      _v.subVectors(cam.position, focus);
      const distance = _v.length();
      if (distance > 0.10) {
        _v.multiplyScalar(1 / distance);
        const clearance = this.room(focus, _v, distance, 0.10);
        if (clearance !== null && clearance < distance) {
          cam.position.copy(focus).addScaledVector(_v, Math.max(0.04, clearance - 0.04));
          this.distCur = Math.min(this.distCur, cam.position.distanceTo(pivot));
        }
      }
      // a lens the body's line cuts short (a rail, a counter at the chest) is as cramped as one a wall stops on
      // the orbit line; judged at the lens the orbit wants, not the one already pulled in, which sees past it
      _pl.copy(pivot).addScaledVector(_dir, maxD).sub(focus);
      const L = _pl.length();
      if (L > 0.1) {
        _pl.multiplyScalar(1 / L);
        const t = this.room(focus, _pl, L, 0.10);
        if (t !== null && t < L) free = Math.min(free, maxD * Math.max(0, t - 0.04) / L);
      }
    }
    // how much of the picture is wall, a few times a second while it could matter
    if (this.cine || sh > 0.05 || this.fpK > 0.05) { this.clutNow = 0; this.clutT = 0; }
    else if ((this.clutT -= dt) <= 0) { this.clutT = 0.1; this.clutNow = this.clutter(cam.position, pivot); }
    this.cramped(pivot, focus, free, !!aim, sh, dt);

    // look
    _v.copy(pivot);
    cam.lookAt(_v);

    // first person, blended over the orbit while the view switches
    if (this.fpK > 0 && opts.fp) {
      this.firstPerson(dt, opts.fp);
      if (this.lock && this.lockSet && this.steering) {
        // the player turns during the blend: the held point goes with the aim
        const cp = Math.cos(this.pitch);
        _v.set(-Math.sin(this.yaw) * cp, -Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
        this.lockP.copy(this.lock === 'in' ? this.eye : cam.position).addScaledVector(_v, clamp(this.aimDist, 1.5, 200));
      } else if (this.lock) {
        // turn the aim so the lens the blend ends at looks at the held point (each frame: the shoulder lens moves with the aim)
        _v.copy(this.lockP).sub(this.lock === 'in' ? this.eye : cam.position).normalize();
        this.yaw = Math.atan2(-_v.x, -_v.z);
        this.pitch = clamp(Math.asin(clamp(-_v.y, -1, 1)), this.lock === 'in' ? FP_UP : SH_UP, this.lock === 'in' ? FP_DOWN : SH_DOWN);
        _fe.set(-(this.pitch + this.fpTilt), this.yaw, this.fpRoll, 'YXZ'); _fq.setFromEuler(_fe);
        this.lockSet = true;
      }
      const e = this.fpK * this.fpK * (3 - 2 * this.fpK);
      if (e >= 1) { cam.position.copy(this.eye); cam.quaternion.copy(_fq); }
      else if (this.lock) {
        // through the blend the lens keeps looking at the held point
        cam.position.lerp(this.eye, e); cam.lookAt(this.lockP);
      } else { cam.position.lerp(this.eye, e); cam.quaternion.slerp(_fq, e); }
      _v.set(0, 0, -8).applyQuaternion(cam.quaternion).add(cam.position);
    }
    if (this.lock && (this.fpK >= 1 || this.fpK <= 0)) this.lock = null;

    // cinematic override (blended)
    this.cineBlend = damp(this.cineBlend, this.cine ? 1 : 0, this.cine ? 5 : 4, dt);
    let fovTarget = this.baseFov;
    if (this.cine) {
      this.cineT += dt;
      this.cinePos.copy(this.cine.pos(this.cineT)); this.cineLook.copy(this.cine.look(this.cineT));
      if (this.cine.fov) fovTarget = this.cine.fov;
    }
    if (this.cineBlend > 0.002) {
      const b = this.cineBlend * this.cineBlend * (3 - 2 * this.cineBlend);
      cam.position.lerp(this.cinePos, b);
      _v.lerp(this.cineLook, b);
      cam.lookAt(_v);
    }

    // shake + kicks
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const s = this.trauma * this.trauma * this.shakeScale * lerp(1, this.fpShake, this.eyeAmount);
    if (s > 0.0001) {
      const t = this.time * 34;
      cam.rotateX((vnoise(t, 1.3, 1) - 0.5) * 0.11 * s);
      cam.rotateY((vnoise(t, 7.7, 2) - 0.5) * 0.11 * s);
      cam.rotateZ((vnoise(t, 3.1, 3) - 0.5) * 0.09 * s);
      // the swept ball leaves 0.3 m around the lens: the shake stays inside it, and well inside when hemmed in.
      // At the eyes it is a shudder of the head, not a lens thrown about.
      const room = lerp(blocked ? 0.08 : 0.3, 0.025, this.eyeAmount);
      cam.position.x += (vnoise(t, 11.1, 4) - 0.5) * room * s;
      cam.position.y += (vnoise(t, 5.5, 5) - 0.5) * room * s;
    }
    this.kickPitch = damp(this.kickPitch, 0, 11, dt); this.kickYaw = damp(this.kickYaw, 0, 11, dt);
    cam.rotateX(this.kickPitch); cam.rotateY(this.kickYaw);

    // fov
    this.fovPunch = damp(this.fovPunch, 0, 7, dt);
    this.fovExtra = damp(this.fovExtra, opts.fovExtra ?? 0, 4, dt);
    if (!this.cine) {
      // aiming down sights narrows the view at the eyes by a factor (a scope a lot); over the shoulder it never aims
      const a = this.stance === 'shooter' ? this.ads : 0;
      fovTarget = lerp(this.baseFov, this.fpFovNow * lerp(1, this.adsZoom, a), this.fpK);
    }
    const fov = fovTarget + this.fovExtra + this.fovPunch + (this.cine ? 0 : this.bigFov * this.bigK);
    // at the eyes the hero's own arms and blade are a hand's breadth from the lens
    const orbitNear = lerp(FP_NEAR, 0.3, smooth(0.12,1.1,this.distCur));
    const near = lerp(orbitNear, FP_NEAR, this.eyeAmount);
    let proj = false;
    if (Math.abs(near - cam.near) > 1e-4) { cam.near = near; proj = true; }
    if (Math.abs(fov - cam.fov) > 0.02) { cam.fov = damp(cam.fov, fov, 10, dt); proj = true; }
    if (proj) cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  /**
   * The eye camera: the feed's eye offset, smoothed so procedural head motion does not shake the
   * view, plus the treatment (dip, roll, nod), kept a ball's width out of walls. Writes `eye` and
   * the orientation into _fq.
   */
  private firstPerson(dt: number, f: FirstPersonFeed) {
    if (!this.fpInit) { this.fpOff.copy(f.off); this.fpBaseY = f.base.y; this.fpDip = f.dip; this.fpRoll = f.roll; this.fpTilt = f.tilt; this.fpInit = true; }
    // steps and kerbs pop the capsule up: ease the feet, but never let them trail far
    this.fpBaseY = clamp(damp(this.fpBaseY, f.base.y, 16, dt), f.base.y - 0.3, f.base.y + 0.3);
    this.fpOff.x = damp(this.fpOff.x, f.off.x, f.hRate, dt);
    this.fpOff.z = damp(this.fpOff.z, f.off.z, f.hRate, dt);
    this.fpOff.y = damp(this.fpOff.y, f.off.y, f.vRate, dt);
    this.fpDip = damp(this.fpDip, f.dip, 12, dt);
    this.fpRoll = damp(this.fpRoll, f.roll, 10, dt);
    this.fpTilt = damp(this.fpTilt, f.tilt, 10, dt);
    _fp.set(f.base.x + this.fpOff.x, this.fpBaseY + this.fpOff.y - this.fpDip, f.base.z + this.fpOff.z);
    // the neck: looking down tips the head forward, so the chest does not fill the view and the feet show
    const nod = Math.sin(clamp(this.pitch + this.fpTilt, -1.2, 1.4));
    const fw = nod > 0 ? FP_NECK.fwd * nod : FP_NECK.back * nod, dn = nod > 0 ? FP_NECK.down * nod : 0;
    _fp.x -= Math.sin(this.yaw) * fw; _fp.z -= Math.cos(this.yaw) * fw; _fp.y -= dn;
    // collision: sweep a ball from inside the capsule out to the eye, so no wall, prop or ceiling is ever seen through
    _fd.copy(_fp).sub(f.anchor);
    const len = _fd.length();
    if (len > 1e-4) {
      _fd.multiplyScalar(1 / len);
      const hit = this.physics.spherecast(f.anchor, _fd, len, FP_R, RAY_EYE);
      if (hit !== null) _fp.copy(f.anchor).addScaledVector(_fd, Math.max(0, hit - 0.01));
    }
    this.eye.copy(_fp);
    _fe.set(-(this.pitch + this.fpTilt), this.yaw, this.fpRoll, 'YXZ');
    _fq.setFromEuler(_fe);
  }
}
