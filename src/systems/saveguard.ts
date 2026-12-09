import RAPIER from '@dimforge/rapier3d-compat';
import { NO_PROGRESS, NoProgressWatch } from './unstuck';

/**
 * Open ground: where the hero may be put down and walk away from (docs/SAVES.md).
 *
 * A saved position, a respawn, a "last safe spot" and the Unstuck button all go through
 * this one test, against the world as it is built now:
 *   finite, inside the zone, not under the terrain, the hero's capsule clear of every fixed
 *   solid, not inside a closed mesh (a rock or a wall grown around the spot), and walkable
 *   ground under the feet within a short drop.
 * Pure Rapier: no three.js and no game, so the suite runs it against a real physics world.
 */

/** the hero's capsule (entities/player.ts builds its collider from these) */
export const HERO_RADIUS = 0.36, HERO_HALF_H = 0.5, HERO_CENTER_Y = HERO_RADIUS + HERO_HALF_H;
/** the hero never stands further out than this on x or z (player.ts clamps every move to it) */
export const WORLD_BOUND = 248.5;
/** steepest ground the hero stands on (player.ts WALK) */
const COS_WALK = Math.cos((50 * Math.PI) / 180);
/**
 * The body test leaves out the capsule's bottom this far up from the feet: a hero standing on a slope
 * or at the foot of a step touches it with the bottom of the capsule, which the controller settles
 * (sunk feet are the feet ball's). The top stays where the head really is: the body is never tested
 * lifted, so a low slab or a leaning board over the head is never "buried".
 */
const LIFT = 0.25;
/** the body test's capsule: the hero's own from LIFT over the feet to the top of the head */
const BODY_HALF_H = HERO_HALF_H - LIFT / 2, BODY_CENTER_Y = HERO_CENTER_Y + LIFT / 2;
/** how far below the feet walkable ground may be and still count as under them */
const DROP = 1.5;
/** feet below the terrain by more than this is under the ground (the surface world has no caves) */
export const UNDER_LAND = 0.3;
/**
 * The feet ball: a ball this big, this far over the feet, inside the hero's capsule by 5 cm all round.
 * A body the controller stood up never touches anything with it; touching, its feet are sunk in a solid
 * (a step, a plinth or a slab grown round the feet) though the chest is clear.
 */
export const FEET_R = 0.2, FEET_UP = 0.25;
/** a rescue must reach its spot from the hero: a line at the knees and one at the chest, clear of solids */
const REACH_LOW = 0.6, REACH_HIGH = 1.4;
/** a spot this close needs no line: no wall fits between with the hero's radius on both sides of it */
const REACH_NEAR = 0.9;
// collision groups as core/physics.ts packs them (kept literal so this file needs no three.js)
const WORLD = 0x0001, PLAYER = 0x0002, PROP = 0x0004, NOCAM = 0x0020;
/** what blocks the hero: the controller's own filter */
const BLOCKS = ((PLAYER & 0xffff) << 16) | (WORLD | PROP | NOCAM);
/** fixed solids only: a mover, a crate or a robot is never the ground a save stands on */
const FIXED = RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
const TRIMESH = 6;
const DIRS = [{ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }];
const ID = { x: 0, y: 0, z: 0, w: 1 };

export type SpotState = 'ok' | 'nan' | 'oob' | 'underground' | 'buried' | 'sunk' | 'inside' | 'noground' | 'steep';
/** the states of a hero put inside the world, as opposed to merely in the air or on a slope */
export const EMBEDDED: ReadonlySet<SpotState> = new Set(['underground', 'buried', 'sunk', 'inside']);
export interface Spot { x: number; y: number; z: number; yaw?: number }
export interface GroundOpts {
  /** on the surface (not in an interior): the terrain is a floor nothing stands under (default true) */
  surface?: boolean;
  /**
   * only spots a hero with the feet at `from` can get to: no wall, gate, door or shell on the way (lines at
   * the knees and the chest, leaving out the solids the hero stands in). Every rescue sets this.
   */
  from?: Spot;
}

export class OpenGround {
  private shape = new RAPIER.Capsule(HERO_HALF_H, HERO_RADIUS);
  private body = new RAPIER.Capsule(BODY_HALF_H, HERO_RADIUS);
  private feet = new RAPIER.Ball(FEET_R);
  private ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  /**
   * @param world the physics world
   * @param terrainH the terrain's height at a point
   * @param self the hero's own collider (never counted)
   * @param sheet the terrain's collider: an open sheet, left out of the inside-a-mesh test
   */
  constructor(public world: RAPIER.World, public terrainH: (x: number, z: number) => number,
    public self: RAPIER.Collider | null = null, public sheet: RAPIER.Collider | null = null) {}

  /** What is wrong with standing at (x, y, z) (the feet), or 'ok'. */
  check(x: number, y: number, z: number, o: GroundOpts = {}): SpotState {
    if (![x, y, z].every(Number.isFinite)) return 'nan';
    if (Math.abs(x) > WORLD_BOUND || Math.abs(z) > WORLD_BOUND) return 'oob';
    const surface = o.surface ?? true;
    if (surface && y < this.terrainH(x, z) - UNDER_LAND) return 'underground';
    if (this.overlaps(x, y, z)) return 'buried';
    if (surface && this.insideMesh(x, y, z)) return 'inside';
    if (this.feetSunk(x, y, z)) return 'sunk';
    const g = this.ground(x, y, z);
    if (!g) return 'noground';
    if (g.ny < COS_WALK) return 'steep';
    return 'ok';
  }
  isOpen(x: number, y: number, z: number, o: GroundOpts = {}): boolean { return this.check(x, y, z, o) === 'ok'; }

  /** a fixed solid the hero's body (its capsule where it stands, less the bottom LIFT m) cuts into, or null */
  overlaps(x: number, y: number, z: number): RAPIER.Collider | null {
    let hit: RAPIER.Collider | null = null;
    this.world.intersectionsWithShape({ x, y: y + BODY_CENTER_Y, z }, ID, this.body, (c) => { hit = c; return false; }, FIXED, BLOCKS, this.self ?? undefined);
    return hit;
  }

  /** a fixed solid the feet ball (FEET_R, FEET_UP over the feet) touches, or null: the feet sunk in it */
  feetSunk(x: number, y: number, z: number): RAPIER.Collider | null {
    let hit: RAPIER.Collider | null = null;
    this.world.intersectionsWithShape({ x, y: y + FEET_UP, z }, ID, this.feet, (c) => { hit = c; return false; }, FIXED, BLOCKS, this.self ?? undefined);
    return hit;
  }

  /** The handles of the fixed solids a hero with the feet at (x, y, z) stands in: the capsule, the feet ball, a closed mesh. */
  embeddingOf(x: number, y: number, z: number): Set<number> {
    const out = new Set<number>(), add = (c: RAPIER.Collider) => { out.add(c.handle); return true; };
    this.world.intersectionsWithShape({ x, y: y + HERO_CENTER_Y, z }, ID, this.shape, add, FIXED, BLOCKS, this.self ?? undefined);
    this.world.intersectionsWithShape({ x, y: y + FEET_UP, z }, ID, this.feet, add, FIXED, BLOCKS, this.self ?? undefined);
    const m = this.insideMesh(x, y, z);
    if (m) out.add(m.handle);
    return out;
  }

  /**
   * A hero with the feet at `from` can get to `to`: nothing solid on the straight lines between at the knees
   * and at the chest but the solids in `skip` (the ones it stands in). A gate, a wall, a door, a shell's skin
   * all cut a line; a spot within REACH_NEAR needs none.
   */
  reach(from: Spot, to: Spot, skip: ReadonlySet<number>): boolean {
    if (Math.hypot(to.x - from.x, to.z - from.z) <= REACH_NEAR) return true;
    const r = this.ray, dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, L = Math.hypot(dx, dy, dz);
    const pass = (c: RAPIER.Collider) => !skip.has(c.handle);
    for (const h of [REACH_LOW, REACH_HIGH]) {
      r.origin = { x: from.x, y: from.y + h, z: from.z }; r.dir = { x: dx / L, y: dy / L, z: dz / L };
      if (this.world.castRay(r, L, true, FIXED, BLOCKS, this.self ?? undefined, undefined, pass)) return false;
    }
    return true;
  }

  /**
   * A closed mesh the spot is inside, or null. A trimesh has no inside for Rapier (a capsule wholly
   * within a rock touches none of its faces), so count crossings: odd going up and odd along at
   * least three of the four level rays, for the same mesh. The terrain sheet is left out.
   */
  insideMesh(x: number, y: number, z: number): RAPIER.Collider | null {
    const o = { x, y: y + HERO_CENTER_Y + LIFT, z }, r = this.ray, cand = new Set<RAPIER.Collider>();
    for (const d of DIRS) {
      r.origin = o; r.dir = d;
      this.world.intersectionsWithRay(r, 400, false, (h) => { const c = h.collider; if (c !== this.sheet && c.shapeType() === TRIMESH) cand.add(c); return true; }, FIXED, BLOCKS, this.self ?? undefined);
    }
    for (const c of cand) {
      if (crossings(c, o, DIRS[0]) % 2 === 0) continue;
      let odd = 0;
      for (let i = 1; i < DIRS.length; i++) if (crossings(c, o, DIRS[i]) % 2 === 1) odd++;
      if (odd >= 3) return c;
    }
    return null;
  }

  /** the ground under the feet within a short drop: how far down, and how level (normal y) */
  ground(x: number, y: number, z: number): { drop: number; ny: number } | null {
    const r = this.ray;
    r.origin = { x, y: y + 0.5, z }; r.dir = { x: 0, y: -1, z: 0 };
    const h = this.world.castRayAndGetNormal(r, 0.5 + DROP, true, FIXED, BLOCKS, this.self ?? undefined);
    return h ? { drop: h.timeOfImpact - 0.5, ny: h.normal.y } : null;
  }

  /** Open floors in the column at (x, z), top first, from `top` down to `bottom`. */
  floors(x: number, z: number, top: number, bottom: number, o: GroundOpts = {}): number[] {
    const out: number[] = [], r = this.ray;
    let y0 = top;
    for (let k = 0; k < 6 && y0 > bottom; k++) {
      r.origin = { x, y: y0, z }; r.dir = { x: 0, y: -1, z: 0 };
      const h = this.world.castRayAndGetNormal(r, y0 - bottom, true, FIXED, BLOCKS, this.self ?? undefined);
      if (!h) break;
      const y = y0 - h.timeOfImpact;
      if (h.normal.y >= COS_WALK && this.check(x, y, z, o) === 'ok') out.push(y);
      y0 = y - 0.05;
    }
    return out;
  }

  /**
   * The nearest open ground to (x, y, z): rings out to `maxR` metres (from `minR`), each column
   * searched from a little above the spot down to a little below it; the floor nearest in height
   * wins within a ring. Null when there is none.
   */
  nearest(x: number, y: number, z: number, o: GroundOpts & { maxR?: number; minR?: number } = {}): Spot | null {
    const maxR = o.maxR ?? 10, minR = o.minR ?? 0, step = 0.75;
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    const surface = o.surface ?? true, from = o.from, skip = from ? this.embeddingOf(from.x, from.y, from.z) : null;
    for (let r = minR; r <= maxR + 1e-6; r += step) {
      const n = r < 0.01 ? 1 : Math.max(6, Math.round((2 * Math.PI * r) / step));
      let best: Spot | null = null, bd = Infinity;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
        if (Math.abs(cx) > WORLD_BOUND || Math.abs(cz) > WORLD_BOUND) continue;
        const base = Number.isFinite(y) ? y : this.terrainH(cx, cz);
        const th = surface ? this.terrainH(cx, cz) : -Infinity;
        const top = Math.max(base, th) + 3, bottom = Math.max(base - 6, th - UNDER_LAND - 0.05);
        for (const fy of this.floors(cx, cz, top, bottom, o)) {
          const d = Math.abs(fy - base);
          if (d < bd && (!from || this.reach(from, { x: cx, y: fy, z: cz }, skip!))) { bd = d; best = { x: cx, y: fy, z: cz }; }
        }
      }
      if (best) return best;
    }
    return null;
  }
}

/** how many times a ray from o along d crosses collider c's surface */
function crossings(c: RAPIER.Collider, o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }): number {
  let n = 0, t0 = 0;
  const r = new RAPIER.Ray(o, d);
  for (let k = 0; k < 32; k++) {
    r.origin = { x: o.x + d.x * t0, y: o.y + d.y * t0, z: o.z + d.z * t0 };
    const t = c.castRay(r, 400 - t0, false);
    if (!(t >= 0)) break;
    n++; t0 += t + 0.002;
  }
  return n;
}

// ---------------------------------------------------------------------------------------------
// Placing a saved hero, and what a save may hold.

export type Facing = Spot & { yaw: number };

/** `s` when it is open ground; else the nearest open ground to it; else `town` (or the open ground nearest that). */
export function openSpotOr(g: OpenGround, s: Facing, town: Facing): Facing {
  if (g.isOpen(s.x, s.y, s.z)) return s;
  const n = g.nearest(s.x, s.y, s.z);
  if (n) return { ...n, yaw: s.yaw };
  if (g.isOpen(town.x, town.y, town.z)) return town;
  const m = g.nearest(town.x, town.y, town.z, { maxR: 25 });
  return m ? { ...m, yaw: town.yaw } : town;
}

/** the part of a save placement reads */
export interface SavedSpot { playTime: number; world?: string; pos: [number, number, number]; yaw: number }
export interface Placement extends Facing {
  /** new: a new game's arrival; saved: the saved spot as it was; moved: the saved spot was not open ground;
   *  other-world: saved in another world (or with no stamp), so the respawn nearest it */
  how: 'new' | 'saved' | 'moved' | 'other-world';
  /** what was wrong with the saved spot ('ok' when nothing) */
  state: SpotState;
}
/**
 * Where a save puts the hero in the world just built (stamp `world`). The saved spot is used only
 * when the save carries this world's stamp, and then only once open ground; anything else ends on
 * open ground near it, or at the respawn the world picks for it.
 */
export function placeSaved(d: SavedSpot, world: string | null, g: OpenGround, o: {
  arrival: Facing; town: Facing;
  /** the field respawn for a hero at (x, z) */
  respawnNear(x: number, z: number): Facing;
  /** the game's own rules for a surface spot (sealed courts, under the ground): game.resolvePos */
  resolve?(x: number, y: number, z: number, yaw: number): Facing;
}): Placement {
  if (d.playTime < 1) return { ...openSpotOr(g, o.arrival, o.town), how: 'new', state: 'ok' };
  if (!world || d.world !== world) return { ...openSpotOr(g, o.respawnNear(d.pos[0], d.pos[2]), o.town), how: 'other-world', state: 'ok' };
  const at = o.resolve ? o.resolve(d.pos[0], d.pos[1], d.pos[2], d.yaw) : { x: d.pos[0], y: d.pos[1], z: d.pos[2], yaw: d.yaw };
  const state = g.check(at.x, at.y, at.z);
  if (state === 'ok') return { ...at, how: 'saved', state };
  const s = openSpotOr(g, at, o.town);
  return { ...s, how: 'moved', state };
}

/**
 * The spot a save may record for a hero standing at `at`: itself on open ground (and not `suspect`: pushed
 * and going nowhere, a trap no test sees), else the last safe spot, else nothing (keep the last one written).
 */
export function spotToSave(g: OpenGround, at: Facing, lastSafe: Facing | null, suspect = false): Facing | null {
  if (!suspect && g.isOpen(at.x, at.y, at.z)) return at;
  return lastSafe ? { x: lastSafe.x, y: lastSafe.y, z: lastSafe.z, yaw: lastSafe.yaw } : null;
}

// ---------------------------------------------------------------------------------------------
// The runtime watch: every way the hero can end up stuck, and the way out of each.

export type StuckWhy = 'nan' | 'oob' | 'fallen' | 'buried' | 'wedged' | 'trapped';
/** what the watch reads off the hero each tick */
export interface HeroState {
  pos: { x: number; y: number; z: number };
  vel: { x: number; y: number; z: number };
  yaw: number;
  grounded: boolean;
  sliding: boolean;
  /** the stick is pushed */
  pushing: boolean;
  /** the stick in world space (x, z; length up to 1), for the no-progress watch; (0, 0) when not pushed */
  pushX?: number; pushZ?: number;
  /** a jump was pressed this tick */
  jumped?: boolean;
  /** the player has the hero: alive, not travelling, no cutscene, no special mode (climb, grapple, ride) */
  free: boolean;
  /** in a portal interior (vault, arena, workings, locks): the terrain is not its floor */
  interior: boolean;
}
export interface Rescue extends Spot { why: StuckWhy; yaw: number }

/** seconds a state must hold before the watch acts */
const HOLD = 0.5;
/** window over which "not moving" is judged, and how little counts as not moving */
const STILL_T = 0.6, STILL_D = 0.05;
/** below the terrain by more than this is a fall through it */
const FALL = 3;
/** how often the watch looks (seconds) */
const TICK = 0.1;
/** how often a safe spot is looked for, and how far the hero walks off one before it is the last safe spot */
const SAFE_T = 0.25, SAFE_LEAVE = 0.5;

/**
 * Watches the hero and says where to put them when they are stuck:
 *   nan     a position that is not a number            -> respawn
 *   oob     outside the zone                          -> last safe spot, else respawn
 *   fallen  under the terrain and not standing         -> last safe spot, else respawn
 *   buried  inside a solid, or under the terrain, or   -> nearest open ground
 *           the feet sunk in one and going nowhere,
 *           for HOLD seconds
 *   wedged  off the ground or sliding and not moving   -> nearest open ground
 *           for STILL_T seconds (a crease, a V-notch, a push against nothing)
 *   trapped pushed going nowhere (unstuck.ts           -> nearest open ground, a step away
 *           NoProgressWatch): two ways far apart; one
 *           push into a wall, or a jump at one, never is
 * Nearest open ground is open ground the hero can get to from where it is (OpenGround.reach: never across
 * a gate, a wall or a door, never into a shell); none, the last safe spot; none, the respawn.
 * The last safe spot is open ground on the surface the hero stood on and then walked SAFE_LEAVE m off (a
 * trap that no test sees is never walked off, so never kept), never while going nowhere; a teleport clears it.
 */
export class StuckWatch {
  lastSafe: Rescue | null = null;
  /** going nowhere while pushed (unstuck.ts) */
  readonly progress = new NoProgressWatch();
  private t = 0; private safeT = 0;
  private buriedT = 0; private fallT = 0; private sunkT = 0;
  private hist: Array<{ t: number; x: number; y: number; z: number; off: boolean }> = [];
  private clock = 0;
  /** open ground stood on: the last safe spot once the hero walks SAFE_LEAVE m off it */
  private pending: Rescue | null = null;
  constructor(public ground: OpenGround, public respawn: () => Spot & { yaw: number }) {}

  /** forget the history (after a rescue) */
  reset() { this.buriedT = 0; this.fallT = 0; this.sunkT = 0; this.hist.length = 0; this.pending = null; this.progress.reset({ x: NaN, y: NaN, z: NaN }); }
  /** the hero was put somewhere (a teleport): nothing here was walked, so no safe spot carries over */
  teleported() { this.reset(); this.lastSafe = null; }

  /** pushed and going nowhere for a moment, or in a solid: this spot is neither kept as safe nor saved */
  get suspect(): boolean { return this.progress.suspect || this.buriedT > 0 || this.sunkT > 0; }

  update(dt: number, h: HeroState): Rescue | null {
    this.clock += dt;
    const p = h.pos;
    // a NaN is acted on at once, whatever the hero is doing
    if (![p.x, p.y, p.z, h.vel.x, h.vel.y, h.vel.z].every(Number.isFinite)) return this.rescue('nan', this.respawnSpot());
    if (!h.free) { this.reset(); return null; }
    const W = this.progress;
    W.step(dt, p, true, h.pushX ?? 0, h.pushZ ?? 0, !!h.jumped, !h.grounded && h.vel.y <= 0);
    this.t += dt;
    if (this.t < TICK) return null;
    const step = this.t; this.t = 0;
    if (Math.abs(p.x) > WORLD_BOUND + 0.5 || Math.abs(p.z) > WORLD_BOUND + 0.5) return this.rescue('oob', this.lastSafe ?? this.respawnSpot());
    const surface = !h.interior, g = this.ground;
    // fallen through the ground: under the terrain and not standing on anything
    const th = surface ? g.terrainH(p.x, p.z) : -Infinity;
    if (p.y < th - FALL && !h.grounded) {
      if ((this.fallT += step) >= HOLD) return this.rescue('fallen', this.lastSafe ?? this.respawnSpot());
    } else this.fallT = 0;
    // buried: the body cuts into a solid, is inside a closed mesh or under the land, pushed or not
    const buried = !!g.overlaps(p.x, p.y, p.z) || (surface && (p.y < th - UNDER_LAND || !!g.insideMesh(p.x, p.y, p.z)));
    if (buried) {
      if ((this.buriedT += step) >= HOLD) return this.rescue('buried', this.nearestOr(p, surface, 0));
    } else this.buriedT = 0;
    // feet sunk: the feet ball in a solid, the chest clear, and going nowhere
    this.sunkT = g.feetSunk(p.x, p.y, p.z) ? this.sunkT + step : 0;
    if (this.sunkT >= HOLD && W.still >= HOLD) return this.rescue('buried', this.nearestOr(p, surface, 0));
    // trapped: pushed going nowhere, and a trap not a wall (tried two ways far apart, or the feet in a solid)
    if (W.held >= NO_PROGRESS.hold && W.trapped(this.sunkT > 0)) return this.rescue('trapped', this.nearestOr(p, surface, 0.75));
    // wedged: off the ground (or sliding) and not moving for a while
    const off = !h.grounded || h.sliding;
    this.hist.push({ t: this.clock, x: p.x, y: p.y, z: p.z, off });
    while (this.hist.length > 2 && this.clock - this.hist[1].t >= STILL_T) this.hist.shift();
    const first = this.hist[0];
    if (this.clock - first.t >= STILL_T && this.hist.every((s) => s.off)) {
      let moved = 0;
      for (const s of this.hist) moved = Math.max(moved, Math.hypot(s.x - first.x, s.y - first.y, s.z - first.z));
      // standing still on open ground is not stuck, whatever the controller says about contact
      if (moved < STILL_D && g.check(p.x, p.y, p.z, { surface }) !== 'ok') return this.rescue('wedged', this.nearestOr(p, surface, 0.75));
    }
    // the last safe spot: open ground on the surface, stood on and walked off; never while going nowhere
    if ((this.safeT += step) >= SAFE_T && surface) {
      this.safeT = 0;
      const q = this.pending;
      if (q && Math.hypot(p.x - q.x, p.z - q.z) > SAFE_LEAVE) { this.lastSafe = q; this.pending = null; }
      if (h.grounded && !h.sliding && !buried && !this.suspect && g.isOpen(p.x, p.y, p.z)) this.pending = { x: p.x, y: p.y, z: p.z, yaw: h.yaw, why: 'buried' };
    }
    return null;
  }

  private respawnSpot(): Spot & { yaw: number } { return this.respawn(); }
  /** the nearest open ground the hero can reach from `p`, else the last safe spot (if it is not where the hero is held), else the respawn */
  private nearestOr(p: Spot, surface: boolean, minR: number): Spot & { yaw?: number } {
    const at = { x: p.x, y: p.y, z: p.z };
    const ls = this.lastSafe && Math.hypot(this.lastSafe.x - at.x, this.lastSafe.z - at.z) > SAFE_LEAVE && this.ground.isOpen(this.lastSafe.x, this.lastSafe.y, this.lastSafe.z) ? this.lastSafe : null;
    return this.ground.nearest(at.x, at.y, at.z, { surface, minR, from: at }) ?? ls ?? this.respawnSpot();
  }
  private rescue(why: StuckWhy, s: Spot & { yaw?: number }): Rescue {
    this.reset();
    return { x: s.x, y: s.y, z: s.z, yaw: s.yaw ?? 0, why };
  }
}
