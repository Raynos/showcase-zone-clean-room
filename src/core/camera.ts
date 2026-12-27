import * as THREE from 'three';
import { CameraContinuity } from './camera-continuity';
import type { CamOccluders } from './camocc';
import { CG, groups, RAY_WORLD, type Physics } from './physics';
import { angleDiff, clamp, damp, dampAngle, lerp, smooth, vnoise } from './util';

const _v = new THREE.Vector3(), _dir = new THREE.Vector3(), _t = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const _fq = new THREE.Quaternion(), _fe = new THREE.Euler(0, 0, 0, 'YXZ'), _fp = new THREE.Vector3(), _fd = new THREE.Vector3();
const _pv = new THREE.Vector3(), _pl = new THREE.Vector3(), _cf = new THREE.Vector3(), _cr = new THREE.Vector3(), _cu = new THREE.Vector3(), _cd = new THREE.Vector3();
const _prevLens = new THREE.Vector3(), _prevLook = new THREE.Vector3();
const _orbitProbe = new THREE.Quaternion(), _neck = new THREE.Vector3();
const _startView = new THREE.Quaternion(), _subject = new THREE.Vector3();
/** radius of the ball swept for camera collision, metres */
const LENS_R = 0.3;
/** under this much free distance behind the hero the third-person lens swings round or rises (cramped) */
const CRAMP = 1.5;
const SHORT_BOOM = CameraContinuity.shortBoom;
const _arcFrom = new THREE.Vector3(), _arcDir = new THREE.Vector3();
const ARC_LIFT = [0, .08, .16, .24, .34, .47, .62];
const ARC_UP = [.78, .33], ARC_SIDE = [0, -.72, .72];

function sightAngle(point: THREE.Vector3, lens: THREE.Vector3, axis: THREE.Vector3) {
  _pl.subVectors(point, lens);
  return Math.atan2(_pl.dot(axis), _pl.dot(_cf));
}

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
const BIG_REACH = 0.49, BIG_FOV = 15;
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
  /** Distance in metres to the speaker. Omit for a deep field of focus. */
  focus?: number;
  /** Omit the playable rig during a conversation close-up. */
  speakerOnly?: boolean;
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
  /** Ordinary foot travel stays steady by default. Rides can opt into the trailing lens. */
  followRun = false;
  /** While unset, honour the old single follow preference on upgraded saves. */
  combatFollow?: boolean;
  get framesCombat() { return this.combatFollow ?? this.autoFollow; }
  /** true when the last manual look happened this frame */
  steering = false;
  /** One continuous stick drag or chord of movement keys has one basis.
   * Only player look rotates that basis. Camera assist can turn the lens
   * a little within it. Releasing the stick adopts the new view. */
  private moveOff = 0;
  private held = false;
  private turnLeft = 0;
  private recovery: { yaw:number; turn:number; pitch:number; tilt:number; t:number; duration:number; route?: 'look' | 'walk'; acquire?: () => THREE.Vector3 | null } | null = null;
  /** yaw the move stick is read against */
  get moveYaw() { return this.yaw + this.moveOff; }
  /** true while coming round to a target from far off-screen */
  private reframe = false;
  /** Lateral separation in melee, in fractions of the half-width at the hero. */
  private meleeFrame = 0;
  private flankRoom = 0;
  private campTurn = false;
  private readonly campView = new THREE.Quaternion();
  private viewReady = false;
  private readonly continuity = new CameraContinuity();
  private bankLift = 0;
  private turnT = 0;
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
    this.reframe = false;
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

  /** At the chest the sightline is much narrower than the lens. A timber
   * brushing Rook's elbow can otherwise cut a clear boom to zero for one
   * frame. Keep the centre ray, physical sweep and full lens clearance. */
  private orbitRoom(o: THREE.Vector3, d: THREE.Vector3, len: number, r: number) {
    const physical = this.physics.spherecast(o,d,len,r,RAY_WORLD);
    if (!this.occ) return physical;
    let wall = this.occ.sweep(o,d,len,r);
    const neck = .55;
    if (wall!==null && wall<neck && len>neck && this.occ.sweep(o,d,neck,.04)===null) {
      _neck.copy(o).addScaledVector(d,neck);
      const rest=this.occ.sweep(_neck,d,len-neck,r);
      wall=rest===null ? null : rest+neck;
    }
    return physical===null ? wall : wall===null ? physical : Math.min(physical,wall);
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
  snap(yaw: number, pitch = 0.2) {
    this.yaw = yaw; this.pitch = pitch; this.inited = false; this.fpInit = false;
    this.recovery = null;
    this.held = false; this.moveOff = this.meleeFrame = this.flankRoom = 0;
    this.bankLift = 0; this.viewReady = false; this.turnT = 0; this.sidestep = false;
    this.frameTurn = this.coverFov = 0;
    this.coverBlend = this.coverHold = this.crampT = this.crampHold = this.crampRest = this.crampDist = this.clutT = 0;
  }
  /** An explicit Route press is an intent to look down one walkable leg.
   * The marker may move on, but the chosen turn has a fixed endpoint. */
  faceRoute(origin: THREE.Vector3, target: THREE.Vector3, still: boolean, steerForward = false) {
    if (this.cine) return;
    this.recenter(origin, this.yaw + Math.PI, target, still);
    if (this.recovery) this.recovery.route = steerForward ? 'walk' : 'look';
  }

  /** A deliberate, one-shot look. When exploring, try the hero's heading
   * first, then nearby headings that have both a clear view and room for
   * the camera. In a duel the selected robot gives the bearing instead. */
  recenter(focus: THREE.Vector3, heading: number, target: THREE.Vector3 | null, still = false,
    acquire?: () => THREE.Vector3 | null) {
    if (this.cine) return;
    const eyes = this.fp || this.stance === 'shooter';
    let yaw = heading + Math.PI, pitch = eyes ? .035 : .22;
    if (target && target.distanceToSquared(focus) > .09) {
      const x = focus.x - target.x, z = focus.z - target.z;
      yaw = Math.atan2(x,z);
      const slope = Math.atan2(focus.y - target.y, Math.max(1,Math.hypot(x,z)));
      pitch = eyes ? clamp(slope,-.8,.85) : clamp(.28 + slope*.65,-.18,.65);
    } else {
      let best = -Infinity;
      for (let i=0;i<16;i++) {
        const offset = (i%2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/8;
        const a = heading + offset;
        _v.set(Math.sin(a),0,Math.cos(a));
        const clear = this.room(focus,_v,5,.25) ?? 5;
        _v.negate(); _v.y = .26; _v.normalize();
        const back = eyes ? 3 : this.room(focus,_v,3,LENS_R) ?? 3;
        const score = clear + .8*back - .83*Math.abs(offset);
        if (score > best) { best=score; yaw=a+Math.PI; }
        if (!i && clear===5 && back===3) break;
      }
    }
    // A pack or a wall can put the visible view well ahead of the orbit.
    // Begin a requested turn from the picture the player actually saw.
    let fromYaw = this.yaw, fromPitch = this.pitch;
    if (!still && !eyes && this.viewReady) {
      _fe.setFromQuaternion(this.campView,'YXZ');
      fromYaw += angleDiff(this.yaw,_fe.y);
      fromPitch = -_fe.x;
    }
    const turn = angleDiff(fromYaw,yaw);
    this.recovery = { yaw:fromYaw, turn, pitch:fromPitch, tilt:pitch-fromPitch, t:0,
      duration:still ? 0 : .18 + .09*Math.abs(turn), acquire };
    this.crampHold = this.crampT = this.coverHold = this.frameTurn = this.shPitchT = 0;
  }
  /**
   * Change view. Only systems/view.ts calls this. `instant` skips the quarter-second blend (a load,
   * a cutscene that owns the picture anyway).
   */
  setView(v: View, instant = false) {
    if (v === this.view && !instant) return;
    this.view = v;
    // the orbit looks down at the hero; the eyes look a little higher for the same aim
    this.pitch = v === 'first' ? clamp(this.pitch - 0.1, FP_UP, FP_DOWN) : clamp(this.pitch + 0.1, -0.62, 1.25);
    this.reframe = false;
    this.inited = false; this.fpInit = false;
    if (instant) this.fpK = v === 'first' ? 1 : 0;
  }

  /** `cut`: take the picture at once instead of blending from the current camera */
  private speakerOnly = false;
  get framingSpeaker() { return this.speakerOnly && this.cineBlend > .57; }
  startCine(shot: CineShot, cut = false) {
    // Remember the shot through the exit blend, while the lens still
    // passes through the player's head, weapons and back attachments.
    this.speakerOnly = !!shot.speakerOnly;
    this.cine = shot; this.cineT = 0; if (cut) this.cineBlend = 1;
  }
  endCine(cut = false) { this.cine = null; if (cut) this.cineBlend = 0; }

  /** forward vector on the ground plane for camera-relative movement */
  forward(out: THREE.Vector3) { const y = this.moveYaw; return out.set(-Math.sin(y), 0, -Math.cos(y)); }
  /** where the lens points on the ground plane (differs from `forward` only while the stick is latched) */
  viewForward(out: THREE.Vector3) { return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }

  /** Where the move stick points this frame (x right, y forward). Call before anything reads `forward`. */
  setStick(x: number, y: number) {
    const held = Math.hypot(x,y) >= .1;
    if (!held) this.moveOff = 0;
    else if (this.recovery?.route) {
      // A new push takes the final bearing immediately. Only a deliberate
      // Route command on a clear road can also turn a held forward run.
      // Sample at the press, never as a strafe drifts back toward centre.
      const m = this.recovery;
      const steer = m.route === 'walk' && m.t === 0 && y >= .55 && Math.abs(x) <= y * .3;
      if (!this.held || steer) this.moveOff = m.yaw + m.turn - this.yaw;
    }
    this.held = held;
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
  private fightBlock = 0;
  private coverFov = 0;
  private coverBlend = 0; private coverHold = 0;
  private readonly coverLens = new THREE.Vector3();
  private readonly coverLook = new THREE.Vector3();
  private sidestep = false;
  private desiredBearing = 0;
  /** In an alley or a close exchange, look along the wall before
   * resorting to an overhead view. Keep that side until the shoulder
   * can return on a clear arc. */
  private besideWall(focus: THREE.Vector3, aim: THREE.Vector3 | null, height: number, short: boolean) {
    const reach = aim ? clamp(this.distWant, 4.5, 8.2) : Math.min(4.1,this.distWant);
    const pitch = clamp(this.pitch + .12, .40, .62), c = Math.cos(pitch);
    const prior = this.sidestep ? Math.atan2(this.coverLens.x,this.coverLens.z) : this.yaw;
    const desired = angleDiff(prior,this.desiredBearing);
    const descending = !this.sidestep && this.coverBlend>.35 && this.coverLens.y>.72*this.coverLens.length();
    const room = (yaw: number, dist: number) => {
      _pv.set(Math.sin(yaw)*c, Math.sin(pitch), Math.cos(yaw)*c);
      return (this.orbitRoom(focus,_pv,dist+.08,LENS_R) ?? dist+.08) - .08;
    };
    const crossing = Math.abs(desired)>.48 && room(prior+desired*.5,2.4)<2.2;
    if (!short && !crossing && room(this.desiredBearing,3.7)>SHORT_BOOM) return false;
    let best = Infinity;
    const step = Math.sign(desired)||1;
    // After an arrival flush against a dead end, only the mouth of the
    // passage may be open. Don't turn the view around in mid-stride.
    const probes=short && !aim ? (this.viewReady ? 12 : 16) : 10;
    for (let i=0; i<=probes; i++) {
      const turn = Math.ceil(i/2) * .33 * (i%2 ? step : -step);
      // A doorway can open to the side one frame before the orbit
      // clears it. Come down on the current bearing first.
      if (descending && Math.abs(turn)>.4) break;
      if (i>4 && best<Infinity) break;
      const d = room(prior+turn,reach);
      if (d < (aim ? 2.6 : 2.15)) continue;
      const cost = .21*Math.abs(turn-desired) + .13*Math.abs(turn) + .55*(1-d/reach);
      if (cost >= best) continue;
      _pl.copy(focus).addScaledVector(_pv,d);
      if (aim) {
        // Bisect the sight lines to the hero and to the marked fighter.
        _t.subVectors(aim,_pl); _t.y += height*.56;
        _v.subVectors(focus,_pl).normalize().add(_t.normalize()).normalize().multiplyScalar(d).add(_pl);
      } else {
        _v.copy(focus); _v.y+=.18;
      }
      const lost = aim ? this.blockedFighter(_pl,_v,aim,height) : 0;
      if (lost > .32 || cost + lost >= best) continue;
      best = cost + lost;
      this.coverLens.copy(_pl).sub(focus); this.coverLook.copy(_v).sub(focus);
      if (!lost && d >= reach-.1 && Math.abs(turn-desired)<.32) break;
    }
    return best < Infinity;
  }
  /**
   * A short boom can put the entire hero inside the near fade. In a slit
   * between two walls a yaw swing won't help. Try lifting on the current
   * bearing, starting at the body (the offset melee pivot may be on a rail).
   * Also try this when low cover hides the fighter on the far side.
   * Keep this separate from input pitch so clearing cover restores the shot.
   */
  private overCover(focus: THREE.Vector3, pivot: THREE.Vector3, aim: THREE.Vector3 | null, height: number, dt: number, heading: number | null) {
    const lens = this.cam.position;
    // Keep the wide shot through a roll past the opponent. Narrowing
    // while the lens is still returning cuts the fighter off at the edge.
    if (this.coverBlend < .05 || !aim || height < 2.4 || height >= 5 || this.idleLook < .35) this.coverFov = 0;
    if (this.cine || this.fpK > .01 || this.shK > .01 || this.stance === 'shooter' || this.shoulder > .1) {
      this.coverFov = this.coverBlend = this.coverHold = 0; this.sidestep = false;
      return false;
    }
    const trapped = lens.distanceToSquared(focus) < 4 || lens.distanceToSquared(pivot) < 1.65 ** 2;
    const tall = trapped && height >= 2.4 && height < 5;
    const ranged = tall && aim && focus.distanceToSquared(aim) > 7 ** 2;
    const fight = aim && (height < 3 || tall) && this.idleLook > .35 && focus.distanceToSquared(aim) < (ranged ? 18 : 10) ** 2
      && Math.abs(angleDiff(this.yaw, Math.atan2(focus.x - aim.x, focus.z - aim.z))) < (tall ? 1.15 : .7) ? aim : null;
    let obscured = false;
    if (fight && this.fightBlock >= .48) {
      // An off-screen opponent also scores as blocked. Let the normal
      // framing bring them round unless there is actual cover in the way.
      _v.subVectors(fight, lens); _v.y += height * .56;
      const len = _v.length();
      if (len > .3) obscured = this.room(lens, _v.divideScalar(len), len - .15, .04) !== null;
    }
    let found = false;
    const previous = fight && (tall ? this.coverBlend > .5 : this.coverHold > 0 && !trapped);
    if (previous) { _prevLens.copy(this.coverLens); _prevLook.copy(this.coverLook); }
    // A deliberate short shot past a post is already a solution. Treating
    // it as a trapped orbit clears crampDist and repeats the zoom at rest.
    const short = trapped || !this.crampDist && lens.distanceToSquared(focus) < SHORT_BOOM**2;
    const nearby = aim ? height<2.4 && focus.distanceToSquared(aim)<7**2 : this.autoFollow;
    // Start clearing a jamb while crossing it diagonally. Walking
    // straight along the boom needs no sideways correction.
    const ahead = 1.7;
    if (nearby && !aim && this.held && heading!==null && !short && this.idleLook>1 && this.viewReady &&
        Math.abs(Math.sin(heading-this.yaw))*ahead>LENS_R) {
      _prevLens.set(Math.sin(heading),0,Math.cos(heading)).multiplyScalar(ahead).add(focus);
      _cd.subVectors(lens,focus).normalize();
      if ((this.orbitRoom(_prevLens,_cd,2,.12)??2)<1.35)
        found = this.besideWall(_prevLens,null,0,true) &&
          this.boomReach(focus,_cd.copy(this.coverLens).normalize(),this.coverLens.length()) >= this.coverLens.length();
    }
    if (!found && nearby && this.idleLook > .35 && (short || this.sidestep || aim && this.clutNow>.16))
      found = this.besideWall(focus,aim,height,short);
    this.sidestep = found;
    // A held direction remains the player's. At rest let the orbit
    // catch up with the clear sight line before walking on.
    if (found && !aim && !this.held && this.idleLook>1)
      this.autoYaw(Math.atan2(this.coverLens.x,this.coverLens.z),3,dt);
    if (!found && (trapped || obscured)) {
      const reach = fight ? clamp(Math.max(this.distWant * 1.35, focus.distanceTo(fight) * 1.9), 5, ranged ? 15 : 11)
        : Math.min(this.distWant, 4);
      let best = trapped ? Infinity : this.fightBlock - .14;
      for (const pitch of [.68, .98, 1.23, 1.43, 1.56, Math.PI / 2, 1.72, 1.82]) {
        const overhead = pitch === Math.PI / 2;
        // A deep gate lintel caps the vertical shot. For a ranged duel
        // try rising just forward of it while still looking downrange.
        if (pitch > Math.PI / 2 && !ranged) break;
        if (overhead && fight && ranged) continue;
        if (overhead && (!fight || tall)) break;
        const c = Math.cos(pitch);
        _pv.set(Math.sin(this.yaw) * c, Math.sin(pitch), Math.cos(this.yaw) * c);
        if (overhead && fight) {
          // A mite pressed against the far face of a drop is only visible
          // from over the box. Keep a small setback along the player's yaw.
          _t.subVectors(fight, focus); _t.y = 0;
          _t.multiplyScalar(Math.min(.56, reach * .32 / Math.max(.1, _t.length())));
          _pv.set(.12 * Math.sin(this.yaw), reach, .12 * Math.cos(this.yaw)).add(_t).normalize();
        }
        let room = this.room(focus, _pv, reach, .14);
        // The capsule can be flush with decorative stonework. Test the
        // centre line when the ball already overlaps at the origin.
        if (room !== null && room < 2.15 && trapped) {
          const ray = this.physics.raycast(focus, _pv, reach, RAY_WORLD);
          room = Math.min(ray?.dist ?? reach, this.occ?.sweep(focus, _pv, reach, 0) ?? reach);
        }
        const d = room === null ? reach : room - .2;
        if (d < 1.95 || (overhead && d < reach - .25)) continue;
        _pl.copy(focus).addScaledVector(_pv, d);
        _v.copy(focus);
        if (pitch > Math.PI / 2 && fight) {
          if (d < reach - .25) continue;
          // Bisect the two sight lines from the clear lens. Aim a little
          // above the chest to leave the health strip above the boss.
          _t.subVectors(fight, _pl); _t.y += height * .72;
          _v.sub(_pl).normalize().add(_t.normalize()).normalize().multiplyScalar(d).add(_pl);
        } else if (tall && fight) {
          // A closed boss door can leave only a vertical strip above
          // the player. Tip this elevated shot toward the opponent so
          // Rook stays in the lower third and the wind-up is visible.
          _t.subVectors(fight, focus); _t.y = 0;
          const gap = _t.length();
          // Keep the bearing through a dodge, even directly under the boss.
          const turn = gap > .1 ? angleDiff(this.yaw, Math.atan2(-_t.x, -_t.z)) : 0;
          const yaw = this.yaw + turn * smooth(.5, 2, gap);
          const tilt = Math.min(.38 * this.cam.fov * Math.PI / 180, Math.max(.32, Math.atan2(gap, d) * .58));
          _v.addScaledVector(_t.set(-Math.sin(yaw), 0, -Math.cos(yaw)), Math.tan(tilt) * d);
        } else if (overhead) _v.add(_t);
        else if (fight) {
          // Split the extra vertical angle between the two combatants.
          _t.subVectors(fight, focus); _t.y += height * .56;
          _v.addScaledVector(_t, Math.min(.49, d * .25 / Math.max(.1, _t.length())));
        }
        const lost = fight ? this.blockedFighter(_pl, _v, fight, height, pitch > Math.PI / 2 ? 86 : this.cam.fov) : 0;
        // Prefer headroom under the lintel, then return to a shallower
        // angle as soon as the player has space to roll away.
        const roomCost = tall ? Math.max(0, 3.8 - d) * .18 : .25 * (1 - d / reach);
        const score = lost + .12 * pitch + roomCost;
        if (score >= best) continue;
        best = score; found = true;
        this.coverLens.copy(_pl).sub(focus); this.coverLook.copy(_v).sub(focus);
        if (!lost && d >= reach - .2) break;
      }
      // Under a projecting lintel the only open line can be along
      // the passage, below the normal pivot. Try the nearest exit first.
      if (trapped && !found) {
        for (let i = 0; i <= 12; i++) {
          const yaw = this.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12;
          _pv.set(Math.sin(yaw), .12, Math.cos(yaw)).normalize();
          const room = this.room(focus, _pv, 3.4, .08);
          const d = room === null ? 3.4 : room - .2;
          if (d < 1.85) continue;
          this.coverLens.copy(_pv).multiplyScalar(d);
          this.coverLook.set(0, 0, 0);
          found = true;
          break;
        }
      }
    }
    // The normal lens crops the fighter off the top of a steep shot.
    if (tall && fight && found) this.coverFov = Math.max(this.coverFov, 86 * smooth(.8, .95, this.coverLens.y / this.coverLens.length()));
    // A guard weaving past a crate corner alternates between clear and
    // hidden. Ease between good angles and let brief gaps pass.
    if (previous && found) {
      const keep = Math.exp(-10 * dt);
      _v.copy(this.coverLens).lerp(_prevLens, keep);
      const len = _v.length();
      if (len > 1.95 && this.room(focus, _v.divideScalar(len), len, .1) === null) {
        this.coverLens.copy(_v).multiplyScalar(len); this.coverLook.lerp(_prevLook, keep);
      }
    }
    this.coverHold = !fight || trapped ? 0 : found ? .32 : Math.max(0, this.coverHold - dt);
    const active = found || this.coverHold > 0;
    this.coverBlend = trapped && found ? 1 : damp(this.coverBlend, active ? 1 : 0, active ? 12 : 7, dt);
    if (this.coverBlend < .01) { this.coverBlend = 0; return false; }
    _pl.copy(focus).add(this.coverLens);
    _v.copy(lens).lerp(_pl, this.coverBlend).sub(focus);
    const len = _v.length();
    if (len < 1.4) return false;
    _v.divideScalar(len);
    // Don't blend through a corner on the way back to the orbit.
    if ((this.room(focus, _v, len, .04) ?? len) < len - .05) {
      if (!found) { this.coverBlend = 0; return false; }
      this.coverBlend = 1;
    }
    lens.lerp(_pl, this.coverBlend);
    pivot.lerp(_v.copy(focus).add(this.coverLook), this.coverBlend);
    return true;
  }
  /** The selected opponent can be clear while a second wind-up is
   * hidden beyond a bank. Raise the eye along the current bearing only
   * when a higher, clear line exists. Keep the pivot and selection. */
  private clearBank(focus: THREE.Vector3, threat: THREE.Vector3 | null | undefined, dt: number) {
    const eye = this.cam.position;
    if (!threat && !this.bankLift) return;
    const range = _cf.subVectors(eye,focus).length();
    if (range<2) { this.bankLift=0; return; }
    _cf.divideScalar(range);
    _cr.crossVectors(_up,_cf).normalize();
    let lift = 0;
    if (threat && _cf.y<.86) {
      for (let i=0;i<=6;i++) {
        const rise = i*.1;
        _pl.copy(_cf).applyAxisAngle(_cr,-rise).multiplyScalar(range).add(focus);
        const d = _cd.subVectors(threat,_pl).length();
        if (d>.3 && this.room(_pl,_cd.divideScalar(d),d-.15,.04)===null) { lift=rise; break; }
      }
    }
    this.bankLift = clamp(lift,this.bankLift-.75*dt,this.bankLift+2*dt);
    if (this.bankLift<=0) return;
    _cf.applyAxisAngle(_cr,-this.bankLift);
    if (this.boomReach(focus,_cf,range)>=range) eye.copy(focus).addScaledVector(_cf,range);
    else this.bankLift=0;
  }

  private frameTurn = 0;
  /** A flanking attacker can cross the narrow edge of a phone before the
   * orbit catches up. From the final, collided lens, turn the shot just
   * enough to share the view. Keep stick orientation and lens position. */
  private shareFrame(dt: number, focus: THREE.Vector3, look: THREE.Vector3, aim: THREE.Vector3 | null, height: number, danger: boolean) {
    if (this.cam.aspect >= 1 || height > 5 || this.idleLook < .35 || this.cine || this.fpK > .01 || this.shK > .01 || this.stance === 'shooter') {
      this.frameTurn = 0;
      return;
    }
    if (!aim && !this.frameTurn) return;
    const lens = this.cam.position;
    _cf.subVectors(look, lens);
    const depth = _cf.length();
    if (depth < .1 || Math.abs(_cf.y) > .94 * depth) { this.frameTurn = 0; return; }
    _cf.divideScalar(depth);
    _cr.crossVectors(_cf, _up).normalize();
    const wide = Math.tan(this.cam.fov * Math.PI / 360) * this.cam.aspect;
    _cd.subVectors(focus, lens);
    const heroDepth = _cd.dot(_cf);
    if (heroDepth < 1) { this.frameTurn = 0; return; }
    const hero = Math.atan2(_cd.dot(_cr), heroDepth);
    const margin = Math.atan(.8 * wide);
    let want = 0;
    if (aim) {
      _cd.subVectors(aim, lens); _cd.y += height * .56;
      const angle = Math.atan2(_cd.dot(_cr), _cd.dot(_cf));
      want = angle - clamp(angle, -margin, margin);
    }
    // A newly selected swing needs the edge immediately. Ease a chase
    // into view and release the offset as the main orbit turns.
    const turn = damp(this.frameTurn, want, 36, dt);
    const edge = Math.atan(.92 * wide) - margin;
    const eased = danger ? clamp(turn, want - edge, want + edge) : turn;
    const next = clamp(eased, hero - margin, hero + margin);
    this.frameTurn = this.campTurn && this.viewReady ? clamp(next,this.frameTurn-1.05*dt,this.frameTurn+1.05*dt) : next;
    if (Math.abs(this.frameTurn) < .0005) this.frameTurn = 0;
    else look.addScaledVector(_cr, depth * Math.tan(this.frameTurn));
  }

  /**
   * Score the shot at the lens the collision sweep actually permits. Missing
   * the chest costs more than missing the feet. Sample two shoulders as well
   * so a narrow rail and a wall across an entire wind-up are different.
   */
  private blockedFighter(lens: THREE.Vector3, pivot: THREE.Vector3, aim: THREE.Vector3, height: number, fov = this.cam.fov) {
    _cf.subVectors(pivot, lens).normalize();
    _cr.crossVectors(_cf, _up).normalize(); _cu.crossVectors(_cr, _cf);
    const tan = Math.tan(fov * Math.PI / 360), wide = tan * this.cam.aspect;
    let lost = 0;
    for (let i = 0; i < 5; i++) {
      const y = i === 0 ? .56 : i === 1 ? .88 : i === 2 ? .14 : .63;
      _cd.subVectors(aim, lens); _cd.y += height * y;
      if (i > 2) _cd.addScaledVector(_cr, (i === 3 ? -1 : 1) * height * (height > 7 ? .33 : .22));
      const z = _cd.dot(_cf), px = _cd.dot(_cr) / (z * wide), py = _cd.dot(_cu) / (z * tan);
      const value = i === 0 ? .36 : .16;
      if (z <= 0 || Math.abs(px) > .92 || py > .57 || py < -.69) { lost += value; continue; }
      const len = _cd.length();
      if (len <= .2) continue;
      _cd.multiplyScalar(1 / len);
      if (this.physics.raycast(lens, _cd, len - .14, RAY_WORLD) || this.occ?.wall(lens, _cd, len - .14) != null) lost += value;
    }
    return lost;
  }
  private cramped(pivot: THREE.Vector3, focus: THREE.Vector3, free: number, aim: THREE.Vector3 | null, height: number, sh: number, dt: number) {
    if (this.cine || sh > 0.05 || this.fpK > 0.05 || this.idleLook < 1 || this.distWant < CRAMP + 0.3 ||
        this.held || !(aim ? this.framesCombat : this.autoFollow)) {
      this.crampT = this.crampHold = this.crampRest = this.crampDist = 0; return;
    }
    if (this.crampDist > 0 && this.crampAt.distanceTo(focus) > CRAMP_WALK) this.crampDist = 0;
    this.crampHold -= dt; this.crampRest -= dt;
    if (this.crampHold > 0) {
      // Clearing a lone post should not spin the route out of view.
      const gap = Math.abs(angleDiff(this.yaw,this.crampYaw));
      this.autoYaw(this.crampYaw, aim ? 5 : Math.min(2.4, 2.18/Math.max(gap,.01)), dt);
      if (!aim) this.pitch = damp(this.pitch, this.crampPitch, 2.2, dt);
      return;
    }
    // A lift rail, eave or gallery wall can fill one side of a wide
    // screen without hiding the hero or the path ahead. Preserve the
    // player's bearing while that line is clear. For a large obstruction
    // try easing closer before looking for another side.
    const clearBearing = !aim && free >= CRAMP + .5;
    const climbing = !aim && focus.y - this.smoothT.y > .06 && free > this.distWant * .85;
    const cluttered = !climbing && this.clutNow > (clearBearing ? .34 : CLUTTER);
    this.crampT = free < CRAMP || cluttered || (aim && this.fightBlock > .47) ? this.crampT + dt : 0;
    if (this.crampT < (aim ? .16 : .3)) return;
    this.crampT = 0;
    // lower is better: a lens with no room is worse than any with room; then the share of wall in its picture,
    // and a little for room given up and for the size of the turn
    const score = (yaw: number, pitch: number, cap = Infinity) => {
      const d = Math.min(cap, this.probe(pivot, focus, yaw, pitch));
      if (d < CRAMP) return 2 - d / CRAMP;
      _pl.copy(pivot).addScaledVector(_pv, d);
      const obstruction = aim ? this.blockedFighter(_pl, pivot, aim, height) : 0;
      return 1.2 * obstruction + 0.9 * this.clutter(_pl, pivot, 4, 6) + 0.1 * (1 - d / this.distWant);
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
    if (clearBearing) {
      if (bestDist) { this.crampDist = bestDist; this.crampAt.copy(focus); }
      return;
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
    this.crampYaw = bestYaw; this.crampPitch = bestPitch; this.crampHold = aim ? .55 : 1.4; this.crampRest = 3; this.crampDist = 0;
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

  /** Movement, a changing target and clearing a post share one turn
   * budget. A held direction always stays in the front half of the view. */
  private autoYaw(want: number, rate: number, dt: number) {
    const delta = angleDiff(this.yaw, want) * (1 - Math.exp(-rate*dt));
    let step = clamp(delta, -this.turnLeft, this.turnLeft);
    if (this.held) {
      // A requested recenter can put the held direction behind the lens.
      // Continue to allow a return toward it without jumping to the cap.
      const limit = Math.max(.62,Math.abs(this.moveOff));
      step = clamp(step,this.moveOff-limit,this.moveOff+limit);
      this.moveOff -= step;
    }
    this.turnLeft -= Math.abs(step);
    this.yaw += step;
  }

  /**
   * Use spare room at the frame edges for a second attacker. Steer only
   * the point we look at. The chosen target, walking basis and aim stay
   * with the player. All angles are relative to the current sight line.
   */
  private sharePack(focus: THREE.Vector3, look: THREE.Vector3, target: THREE.Vector3, height: number, threat?: THREE.Vector3 | null) {
    const cam = this.cam, depth = _cf.subVectors(look, cam.position).length();
    if (depth < .1 || Math.abs(_cf.y) > .94 * depth) return;
    _cf.divideScalar(depth);
    _cr.crossVectors(_cf, _up).normalize();
    _cu.crossVectors(_cr, _cf);
    _t.copy(target); _t.y += height * .56;
    const half = Math.tan(cam.fov * Math.PI / 360);
    for (let i = 0; i < 2; i++) {
      const axis = i ? _cu : _cr, extent = i ? half : half * cam.aspect;
      const selected = sightAngle(_t, cam.position, axis);
      const incoming = threat ? sightAngle(threat, cam.position, axis) : selected;
      const safe = Math.atan(extent * (threat ? .71 : .80));
      if (Math.abs(incoming) <= safe) continue;
      // Both intervals include zero. If someone is already outside, a
      // second attack may bring them back but must not push them farther out.
      const hero = sightAngle(focus, cam.position, axis);
      const margin = Math.atan(extent * (i ? .83 : .71)), edge = Math.atan(extent * .94);
      const need = incoming - clamp(incoming, -safe, safe);
      let shift = clamp(need, Math.min(0, hero - margin), Math.max(0, hero + margin));
      shift = clamp(shift, Math.min(0, selected - edge), Math.max(0, selected + edge));
      const limit = i ? .485 : .35;
      look.addScaledVector(axis, Math.tan(clamp(shift, -limit, limit)) * depth);
    }
  }

  /** When a side step clears a post, the eye can translate several metres
   * in a frame even with a slow turn. Ease the direction from the last
   * eye position while there is still room to see the hero. */
  private slideBoom(focus: THREE.Vector3, dir: THREE.Vector3, length: number, dt: number) {
    if (dir.dot(_arcFrom) >= 1 - .14 * .14 * .5) return;
    const distance = _arcDir.copy(_arcFrom).distanceTo(dir);
    _arcDir.lerp(dir, Math.min(1, dt * 1.9 / distance)).normalize();
    _t.copy(_arcDir).applyQuaternion(_fq.copy(this.campView).invert());
    const limit = .75 * _t.z * Math.tan(this.cam.fov * Math.PI / 360);
    if (Math.abs(_t.x) >= limit * this.cam.aspect || Math.abs(_t.y) >= limit) return;
    if ((this.orbitRoom(focus, _arcDir, length, .15) ?? length) >= Math.min(3.1, length)) dir.copy(_arcDir);
  }

  /** An obstacle can enter the arc during a roll. Try the same bearing
   * with Rook off-centre before resorting to a sudden turn around the far
   * side of the obstacle. Only reached if the usual orbit is blocked. */
  private liftBoom(focus: THREE.Vector3, length: number) {
    const cam = this.cam;
    const h = Math.tan(cam.fov * Math.PI / 360), w = h * Math.min(1.8, cam.aspect);
    const pitch = Math.asin(clamp(_cf.set(0, 0, 1).applyQuaternion(this.campView).y, -1, 1));
    let best = -Infinity;
    for (const rise of ARC_LIFT) {
      if (pitch + rise > Math.PI / 2 + .05) break;
      _orbitProbe.copy(this.campView).multiply(_fq.setFromEuler(_fe.set(-rise, 0, 0, 'YXZ')));
      for (const up of ARC_UP) for (const side of ARC_SIDE) {
        _cf.set(side * w, up * h, 1).normalize().applyQuaternion(_orbitProbe);
        const reach = length + .04;
        const free = (this.orbitRoom(focus, _cf, reach, .12) ?? reach) - .04;
        if (free < 1.7) continue;
        const score = .15 * Math.min(free, 4) - .06 * Math.abs(side) - .75 * _arcFrom.distanceTo(_cf) - .8 * rise;
        if (score < best) continue;
        best = score;
        _prevLens.copy(_cf).multiplyScalar(free);
        cam.quaternion.copy(_orbitProbe);
      }
      if (best > -.8 * rise) break;
    }
    if (best === -Infinity) return false;
    this.campView.copy(cam.quaternion);
    return true;
  }

  // Narrow sight line near the body, full lens clearance at the eye.
  private readonly boomReach = (focus: THREE.Vector3, dir: THREE.Vector3, range: number) => {
    let hit = this.orbitRoom(focus,dir,range,.12);
    if (hit!==null && hit<.55 && this.physics.spherecast(focus,dir,range,.12,RAY_WORLD)===null &&
        this.occ?.sweep(focus,dir,range,0)==null) {
      _t.copy(focus).addScaledVector(dir,.55);
      const rest = this.room(_t,dir,range-.55,.12);
      hit = rest===null ? null : .55+rest;
    }
    if (hit!==null) range = hit-.22;
    if (range<1.5) return 0;
    _t.copy(focus).addScaledVector(dir,range-.65);
    const end = this.room(_t,dir,.65,LENS_R);
    if (end!==null) {
      if (end<.04) return 0;
      range -= .69-end;
    }
    _t.copy(focus).addScaledVector(dir,range);
    _neck.copy(dir).negate();
    return this.occ?.wall(_t,_neck,range-.1)!=null ? 0 : range;
  };

  private readonly visible = (subject: THREE.Vector3, eye: THREE.Vector3, view: THREE.Quaternion) => {
    const d = _cd.subVectors(subject,eye).length();
    _pl.copy(_cd).applyQuaternion(_fq.copy(view).invert());
    const margin = -.93*_pl.z*Math.tan(this.cam.fov*Math.PI/360);
    if (Math.abs(_pl.x)>margin*this.cam.aspect || Math.abs(_pl.y)>margin) return false;
    return d>.2 && !this.physics.raycast(eye,_cd.divideScalar(d),d-.1,RAY_WORLD)
      && this.occ?.wall(eye,_cd,d-.1)==null;
  };

  /** Cover can force an instant change of boom, even with a gentle orbit.
   * Advance the view along an arc around the hero so the hero keeps their
   * screen position. Shorten the arc at walls. An obstructed arc yields
   * immediately to the collision solver. Manual look is always direct. */
  private easeOrbit(focus: THREE.Vector3, dt: number, lookX: number, pitchDelta: number,
    pack: boolean, subject: THREE.Vector3 | null, limit: number, selected: THREE.Vector3 | null, anticipate: boolean) {
    const cam=this.cam, q=cam.quaternion;
    const eligible = !this.cine && this.cineBlend<.002 &&
      this.fpK<.01 && this.shK<.01 && !this.fp && this.stance==='melee';
    const resume = this.viewReady && eligible;
    const step = (this.campTurn ? 2.55 : 3.1)*dt;
    if (resume && this.steering) {
      // Apply the player's gesture directly to the last visible view.
      // Starting a drag must not jump to an unfinished automatic turn.
      this.campView.premultiply(_fq.setFromAxisAngle(_up,lookX));
      this.campView.multiply(_fq.setFromEuler(_fe.set(-pitchDelta,0,0,'YXZ')));
    }
    _startView.copy(this.campView);
    if (resume && (this.campView.angleTo(q)>(this.steering || this.idleLook < .35 ? 1e-5 : step) || pack && this.coverBlend>.05)) {
      _fq.copy(q).invert();
      _cd.subVectors(cam.position,focus).applyQuaternion(_fq);
      // A held look owns the rendered orientation, including a zero
      // delta while the finger rests. Ease the offset out on release.
      if (!this.steering) this.campView.rotateTowards(q, this.idleLook < .35
        ? Math.min(step, this.campView.angleTo(q)*(1-Math.exp(-9*dt))) : step);
      const length = _cd.length();
      if (length>CRAMP) {
        // A wall can close faster than the smoothed arc can rise. Find
        // the least extra turn that keeps a full body clear of the lens.
        // If none fits, keep the collision solver's elevated view.
        _cd.divideScalar(length);
        let lo=0, hi=1;
        for(let i=0;i<5;i++) {
          const t=i ? (lo+hi)*.5 : 0;
          _orbitProbe.copy(this.campView).slerp(q,t);
          _cf.copy(_cd).applyQuaternion(_orbitProbe);
          if (!i && pack) this.slideBoom(focus, _cf, length, dt);
          let room=this.orbitRoom(focus,_cf,length,LENS_R);
          // The orbital sweep includes elbow room. In a narrow passage
          // the body can have that margin while the top of a doorway
          // doesn't. Try the same clearance used by the elevated shot.
          if (!i && room!==null && room<1.88 && this.coverBlend>.05)
            room=this.orbitRoom(focus,_cf,length,.14);
          const distance=room===null ? length : Math.min(length,room-.03);
          const clearance = !i && !this.campTurn && this.coverBlend>.05 ? 1.6 : 1.85;
          if(distance<Math.min(clearance,length)) {
            if (!i && pack && this.liftBoom(focus, length)) { hi=0; break; }
            lo=t; continue;
          }
          hi=t;
          _prevLens.copy(_cf).multiplyScalar(distance);
          if(!i) break;
        }
        if(hi<1) {
          cam.position.copy(focus).add(_prevLens);
          q.copy(this.campView.slerp(q,hi));
        }
      }
    }
    // The large-target solver owns its pull-back. Still remember its
    // last shot for the handoff back to ordinary melee.
    // _startView already contains the entire gesture. Spend no extra
    // turn on cover while that view has a safe place for the eye.
    if (eligible) this.continuity.update(cam,focus,dt,resume && this.bigK<.01,
      this.boomReach,_startView,this.steering ? 0 : step,subject,this.visible,limit,selected,anticipate);
    this.campView.copy(q);
    this.viewReady=eligible;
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
    lookHeld?: boolean;
    /** feet of the target to keep framed: pass it only while the player is engaged with it */
    aimTarget?: THREE.Vector3 | null;
    /** height of that target's top above its feet; tall ones get the large-target framing */
    aimHeight?: number;
    danger?: boolean;
    meleeDuel?: boolean;
    /** Outdoor camp assist. The preferred shoulder looks along the bank. */
    openSide?: number;
    campFight?: boolean;
    /** Centre of a pack attack, even when attacking a different machine. */
    packThreat?: THREE.Vector3 | null;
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
        // The first ADS sample establishes the lock from the old picture.
        // Include this frame's gesture before solving the new parallax.
        _v.set(0, 0, -1);
        if (opts.lookX || opts.lookY) {
          _fe.setFromQuaternion(this.cam.quaternion, 'YXZ');
          _fe.y += opts.lookX;
          _fe.x = clamp(_fe.x + opts.lookY, -FP_DOWN, -FP_UP);
          _v.applyEuler(_fe);
        } else _v.applyQuaternion(this.cam.quaternion);
        this.lockP.copy(this.cam.position).addScaledVector(_v, clamp(this.aimDist, 1.5, 200));
        this.lock = adsFp ? 'in' : 'out'; this.lockSet = false;
      }
    }
    const first = (this.view === 'first' || adsFp) && !!opts.fp;
    const rate = adsFp || this.lock ? 15 : 11;
    this.fpK = first ? (this.fpK > 0.995 ? 1 : damp(this.fpK, 1, rate, dt)) : this.fpK < 0.005 ? 0 : damp(this.fpK, 0, rate, dt);
    const shooter = this.stance === 'shooter';
    this.shK = shooter ? (this.shK > 0.995 ? 1 : damp(this.shK, 1, 9, dt)) : this.shK < 0.005 ? 0 : damp(this.shK, 0, 9, dt);
    const wasSteering = this.steering;
    this.steering = !!opts.lookHeld || Math.abs(opts.lookX) + Math.abs(opts.lookY) > 0.0005;
    // Leave the view where the player released it. A framing offset
    // inherited from a flanker must not unwind the drag after a kill.
    if (wasSteering && !this.steering && this.viewReady && !this.cine && !this.recovery && !first && !shooter) {
      _fe.setFromQuaternion(this.campView,'YXZ');
      const turn = angleDiff(this.yaw,_fe.y);
      if (this.held) this.moveOff -= turn;
      this.yaw += turn;
      this.pitch = clamp(-_fe.x,-.62,1.25);
    }
    if (this.steering) this.idleLook = 0; else this.idleLook += dt;
    if (this.steering || this.cine) this.recovery = null;
    // A requested turn can start mid-roll. Rook and the target can each
    // travel several metres before it ends. Refresh that one bearing only
    // during the turn. A look, shot, aim or change of stance releases it.
    const recovering = this.recovery;
    if (recovering?.acquire) {
      const to = shooter ? recovering.acquire() : null;
      if (!to) this.recovery = null;
      else {
        const x = focus.x - to.x, z = focus.z - to.z;
        if (x*x + z*z > .09) {
          const m = recovering;
          m.turn += angleDiff(m.yaw + m.turn, Math.atan2(x,z));
          m.tilt = clamp(Math.atan2(focus.y + (first ? .52 : 0) - to.y, Math.max(1, Math.hypot(x,z))), -.8, .85) - m.pitch;
        }
      }
    }
    if (this.recovery) {
      const m = this.recovery;
      m.t += dt;
      const k = m.duration > 0 ? smooth(0,m.duration,m.t) : 1;
      const y = m.yaw + m.turn*k;
      if (this.held) this.moveOff -= y - this.yaw;
      this.yaw = y; this.pitch = m.pitch + m.tilt*k;
      this.viewReady = false; this.idleLook = 0;
      if (k >= 1) this.recovery = null;
    }
    // A cover shot can be looking almost straight down with the orbit
    // still nearly level. Limit the gesture from the visible pitch so a
    // downward drag can't cross the pole and reverse the next bearing.
    const inputPitch = this.steering && this.viewReady && !first && !shooter && !this.cine
      ? -_fe.setFromQuaternion(this.campView,'YXZ').x : this.pitch;
    this.yaw += opts.lookX;
    this.pitch = first ? clamp(inputPitch - opts.lookY, FP_UP, FP_DOWN)
      : shooter ? clamp(inputPitch - opts.lookY, SH_UP, SH_DOWN)
      : clamp(inputPitch - opts.lookY, Math.min(-.62,inputPitch), Math.max(1.25,inputPitch));
    if (!first && !shooter) this.zoom = clamp(this.zoom + opts.zoom, 0.55, 1.7);
    // a gun is carried level: coming into the stance, a pitch that looked down at the hero eases up once
    if (this.shPitchT > 0) {
      this.shPitchT = this.steering ? 0 : this.shPitchT - dt;
      if (shooter && !this.steering && this.autoFollow) this.pitch = damp(this.pitch, Math.min(this.pitch, 0.05), 7, dt);
    }
    // first person on a ride: the view drifts round to the heading once the player stops steering
    if (first && opts.fp!.heading !== null && this.autoFollow && this.idleLook > 0.7 && opts.speed > 1.5) {
      this.yaw = dampAngle(this.yaw, opts.fp!.heading + Math.PI, 1.5 * Math.min(1, opts.speed / 6), dt);
    }

    // first person and the shooter stance never turn the view by themselves: no target framing, no
    // swing behind a retreat, no follow assist. The crosshair is the player's alone.
    const own = first || shooter;
    const aim = own || !this.framesCombat ? null : opts.aimTarget ?? null;
    const flee = aim || own || !this.framesCombat ? 0 : opts.flee ?? 0;
    this.turnT = own || this.cine ? 0 : (opts.campFight || (aim && (opts.aimHeight ?? 1)<5))
      ? .6 : Math.max(0,this.turnT-dt);
    this.campTurn = this.turnT>0;
    this.turnLeft = (this.held ? 1.22 : this.campTurn ? 1.94 : 2.6) * dt;
    const moving = !own && opts.moveHeading !== null && opts.speed > 1.5;
    if (this.autoFollow && this.followRun && this.idleLook > 1.1 && moving && !aim && !this.cine) {
      // Let a held diagonal settle. Pure strafing and backing out of an
      // attack must never turn into a U-turn across the same hazard.
      const want = opts.moveHeading! + Math.PI;
      const d = Math.abs(angleDiff(this.yaw,want));
      if (this.crampRest <= 0 && d > .05 && d < 1.18)
        this.autoYaw(want,(flee ? 1.6 : .9)*Math.min(1,opts.speed/6),dt);
      if (this.bigK < 0.05) this.pitch = damp(this.pitch, 0.2, 0.5, dt);
    }
    // A tall opponent entirely downhill needs slope tracking too. The
    // headroom solver assumes the opponent's head is above our feet.
    const targetHeight = opts.aimHeight ?? 1;
    const openSide = this.framesCombat && this.idleLook > .8 ? opts.openSide ?? 0 : 0;
    const meleeSide = openSide || this.side;
    let pinched = false;
    this.desiredBearing = this.yaw;
    const downhill = aim && targetHeight >= 2.8 && aim.y + targetHeight < focus.y - 1;
    // soft target framing: nudge yaw so the engaged target stays on screen
    if (aim && !this.cine && this.idleLook > (opts.danger ? .8 : 1.15) && this.crampHold <= 0) {
      const height = targetHeight;
      const gap = Math.hypot(aim.x - focus.x, aim.z - focus.z);
      // Break the line through Rook's shoulders. At sword range the target
      // now lands beside Rook even when three robots share the fight.
      const cant = height < 3 && opts.meleeDuel
        ? (openSide ? Math.min(.82, (this.cam.aspect < 1 ? 1.7 : 3.3) / Math.max(1,gap))
                    : Math.min(.39, .94 / Math.max(1,gap))) * meleeSide : 0;
      this.desiredBearing = Math.atan2(focus.x - aim.x, focus.z - aim.z) + cant;
      let want = height<2.4 && this.sidestep ? Math.atan2(this.coverLens.x,this.coverLens.z) : this.desiredBearing;
      let d = Math.abs(angleDiff(this.yaw, want));
      // a tall target must stay inside a narrow portrait frame; a small one may wander before the camera follows
      const dead = opts.danger ? .095 : lerp(0.21, 0.1, this.bigK);
      if (d > 1.2) this.reframe = true; else if (d < dead) this.reframe = false;
      // A circling mite can cross behind the hero several times in a
      // combo. Leave the route alone while both are clearly readable
      // in the last frame. Start helping again before either hits an edge.
      let framed = false;
      if (opts.campFight && opts.meleeDuel && height<2.4 && gap<6.5 && this.viewReady &&
          !openSide && this.coverBlend<.05 && this.fightBlock<.32) {
        _v.copy(aim); _v.y += .56*height; _v.project(this.cam);
        _t.copy(focus).project(this.cam);
        const apart = Math.abs(_v.x-_t.x)*this.cam.aspect > .13 || Math.abs(_v.y-_t.y) > .24;
        framed = apart && Math.abs(_v.x)<.58 && Math.abs(_v.y)<.46 && _v.z>0 && _v.z<1;
        // A hit can push Rook into the face of a rail while both bodies
        // still look clear. Use the actual displacement to start the turn
        // before the last open sight line disappears.
        if (framed && !this.held && opts.speed<.3 && this.cam.aspect>1 && d>1.2) {
          _t.subVectors(focus,this.smoothT); _t.y=0;
          pinched = _t.lengthSq()>.03**2 && this.room(focus,_t.normalize(),.75,.06)!==null;
          if (pinched) framed=false;
        }
        // A machine passing between Rook and the lens needs just enough
        // space beside Rook to read the strike. Follow the nearer shoulder
        // through the crossing instead of chasing a half turn and undoing
        // it on the next switch. Leave the normal pursuit near an edge.
        if (!pinched && gap<2.55 && Math.abs(_v.x)<.65 && Math.abs(_v.y)<.62 && _v.z>0 && _v.z<1) {
          const rear = Math.atan2(aim.x-focus.x,aim.z-focus.z);
          const offset = angleDiff(rear,this.yaw);
          if (Math.abs(offset)<1.18) {
            const spread = Math.min(.89,.98/Math.max(1,gap));
            const side = Math.abs(offset)<.1 ? meleeSide : Math.sign(offset);
            framed = apart || Math.abs(offset)>=spread;
            want = rear + side*spread;
            d = Math.abs(angleDiff(this.yaw,want));
          }
        }
      }
      if (!framed && d > dead && gap > .45) {
        const rate = opts.danger ? 4.3 : this.reframe ? 3.3 : 2.5;
        this.autoYaw(want, rate, dt);
      }
      if ((height < 2.8 || downhill) && this.bigK < .05 && gap > .45) {
        const slope = Math.atan2(aim.y - focus.y + 1, Math.max(2, gap));
        const desired = clamp(.36 - slope * .7, -.12, downhill ? .69 : .62);
        this.pitch = downhill && !this.inited ? desired : damp(this.pitch, desired, downhill ? 6 : 2.8, dt);
      }
    } else if (!aim) this.reframe = false;

    // large-target framing
    const cfg = this.shoulderCfg, sh = this.shK;
    // Leave a flanker-sized margin on a narrow phone. An attacker can
    // cross from one side to the other faster than a comfortable turn.
    const narrowFight = this.cam.aspect<.72 && this.campTurn && opts.meleeDuel && aim;
    const smallDuel = narrowFight ? 1-smooth(2,2.8,targetHeight) : 0;
    // The boom already eases out. Ease the return as well so the last
    // kill or a weapon change never gives an abrupt push forward.
    this.flankRoom = smallDuel > this.flankRoom ? smallDuel : damp(this.flankRoom,smallDuel,3.4,dt);
    // When two attacks split across a phone, a pan alone trades one off
    // the edge for the other. Make room while the second fighter closes.
    const split = narrowFight && opts.packThreat && this.idleLook>.35
      ? smooth(3,6,aim.distanceTo(opts.packThreat))*smallDuel : 0;
    const baseDist = lerp(this.dist * this.zoom * (opts.distMul ?? 1) * (1+.19*this.flankRoom+.16*split), cfg.dist, sh);
    let big = 0;
    if (aim && opts.aimHeight && opts.aimHeight > 2.4 && !downhill && !this.cine) {
      const gap = Math.hypot(aim.x - focus.x, aim.z - focus.z);
      const need = this.solveBig(focus.y - 1, aim.y + opts.aimHeight, gap, baseDist, this.baseFov + (opts.fovExtra ?? 0), this.bigRoom);
      big = smooth(2.4, 3.4, opts.aimHeight) * Math.max(need, this.bigK > 0.5 ? 0.6 : 0);
    }
    const acquire = targetHeight>=5 ? 5 : 4;
    this.bigK = damp(this.bigK, big, big > this.bigK ? acquire : 1.9, dt);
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
    // The giant solver budgets the full width for outstretched arms.
    if (opts.meleeDuel && aim && !this.cine && targetHeight<5) {
      const gap = Math.hypot(aim.x - focus.x, aim.z - focus.z);
      const bearing = Math.atan2(focus.x - aim.x, focus.z - aim.z);
      const inFront = 1 - smooth(0.38, 1.05, Math.abs(angleDiff(this.yaw, bearing)));
      separation = meleeSide * inFront * (1 - smooth(14, 22, gap)) * (1 - this.bigK) * (this.cam.aspect < 1 ? 0.33 : 0.36);
    }
    this.meleeFrame = damp(this.meleeFrame, separation, Math.abs(separation) > Math.abs(this.meleeFrame) ? 3.6 : 5.2, dt);
    if (sh > 0.001 || Math.abs(this.meleeFrame) > 0.001) {
      const tanH = Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.aspect;
      const depth = Math.max(0.6, this.distCur) * tanH;
      const shoulderOffset = Math.max(cfg.frac * depth, HERO_HALF + cfg.clear * depth);
      const meleeOffset = clamp(depth * this.meleeFrame,-1.05,1.05) * (1 - this.fpK);
      const off = lerp(meleeOffset, this.side * shoulderOffset, sh);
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
    // (a wall is never seen through); out again over 0.4s, so a post or an edge the line brushes
    // past does not pump the lens in and out
    const previousRoom = this.distCur;
    if (this.crampDist > 0 && this.crampDist < maxD) { maxD = this.crampDist; this.distCur = damp(this.distCur, maxD, maxD < this.distCur ? 3 : 2.2, dt); }
    else if (maxD < this.distCur) this.distCur = blocked ? maxD : damp(this.distCur,maxD,40,dt);
    else this.distCur = damp(this.distCur, maxD, 7.5, dt);
    const cam = this.cam;
    const pack = !!(aim && targetHeight < 2.4 && opts.campFight && this.idleLook > .35 && !this.cine && !this.steering);
    if (pack) _arcFrom.subVectors(cam.position, focus).normalize();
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
    else if ((this.clutT -= dt) <= 0) {
      this.clutT = 0.1; this.clutNow = this.clutter(cam.position, pivot);
      this.fightBlock = aim ? this.blockedFighter(cam.position, pivot, aim, opts.aimHeight ?? 1) : 0;
    }
    const lifted = this.overCover(focus, pivot, aim, opts.aimHeight ?? 1, dt, opts.moveHeading);
    // At rest in an alley, let the normal assist turn down the passage
    // while the elevated view keeps the player visible through the turn.
    const alley = !aim && !this.sidestep && !opts.latch && opts.speed < .3 && this.coverLens.y > 3.2;
    // A hillside fills the lower frame when looking down. Don't turn
    // away from a clear opponent just because the terrain scores as wall.
    if ((lifted && !alley) || (downhill && free > CRAMP && this.fightBlock < .36))
      this.crampT = this.crampHold = this.crampDist = 0;
    else this.cramped(pivot, focus, free, aim, opts.aimHeight ?? 1, sh, dt);

    if (pack) {
      // When pinned between two sight lines, a long sideways orbit can
      // cross an entire alley on the next hit. Keep the turn close where
      // a wide screen has room for both fighters.
      if (this.sidestep && cam.aspect>=1 && this.coverBlend>.8) {
        const radius = _cd.subVectors(cam.position,focus).length();
        if (radius>3.6 && _cd.divideScalar(radius).dot(_arcFrom)<.8 && this.boomReach(focus,_cd,3.6)>=3.6)
          cam.position.copy(focus).addScaledVector(_cd,3.6);
      }
      this.clearBank(focus,opts.packThreat,dt);
    } else this.bankLift = 0;

    // look
    _v.copy(pivot);
    this.shareFrame(dt, focus, _v, aim, opts.aimHeight ?? 1, !!opts.danger);
    if (pack && aim) this.sharePack(focus, _v, aim, targetHeight, opts.packThreat);
    cam.lookAt(_v);
    if (pack && aim) { _subject.copy(aim); _subject.y+=targetHeight*.56; }
    const subject = pack && (!this.bankLift || opts.packThreat && opts.packThreat.distanceToSquared(_subject)<.25)
      ? opts.packThreat ?? _subject : null;
    // A roll can outrun the boom. Don't extend into a side opening
    // while the original passage is still closing behind Rook.
    const closing = pack && this.sidestep && opts.speed>CameraContinuity.speed &&
      this.distCur<SHORT_BOOM && this.distCur<previousRoom;
    const selected = subject && subject!==_subject && cam.aspect<1 && this.coverBlend<.1 && !this.bankLift
      ? _subject : null;
    this.easeOrbit(focus,dt,opts.lookX,this.steering ? this.pitch-inputPitch : 0,pack,subject,
      pinched ? 2.6 : closing ? SHORT_BOOM : Infinity,selected,
      pack && !opts.danger && !opts.packThreat && opts.speed>CameraContinuity.speed);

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
    this.fovExtra = damp(this.fovExtra, (opts.fovExtra ?? 0) + (narrowFight ? 4+4*smallDuel : 0), 4, dt);
    if (!this.cine) {
      // aiming down sights narrows the view at the eyes by a factor (a scope a lot); over the shoulder it never aims
      const a = this.stance === 'shooter' ? this.ads : 0;
      fovTarget = lerp(this.baseFov, this.fpFovNow * lerp(1, this.adsZoom, a), this.fpK);
    }
    const fov = Math.max(this.coverFov, fovTarget + this.fovExtra + this.fovPunch + (this.cine ? 0 : this.bigFov * this.bigK));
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
