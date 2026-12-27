import type { Game } from '../game';
import { CAMPS, ELITES } from '../data/enemies';
import { LOCKS, VAULT, WORKINGS } from '../world/layout';
import { EAST_LANDING, LIFT_STEP } from '../world/vault-ascent';
import type { RoutePoint, Router } from './route';

export interface Destination extends RoutePoint {
  label: string; y?: number; r?: number; via?: RoutePoint;
  handoff?: boolean; // a named next speaker between the opening jobs
  mapOnly?: boolean; // known destination while a local interaction still owns the view
  plate?: string; // a station or courier already labelled in the world
  aim?: RoutePoint; // from a lookout, face this point but stay here
}

/** A short sightline across the service wall can hide a long, sealed detour.
 * Rank real approaches, favouring the district the giver actually described
 * and avoiding a pack several levels up when an easier one is standing. */
export function huntCamp(g: Game, gates: Router, kind: string | null, nightOnly: boolean,
                         district?: number, previous?: RoutePoint | null): Destination | null {
  const p = g.player.pos, level = g.state.d.level, night = g.env.isNight();
  const live = new Map(g.mobs.camps.map(c => [c.def, c]));
  let best: Destination | null = null, rank = Infinity, distance = Infinity;
  for (const c of CAMPS) {
    if (kind ? c.kind !== kind : c.lo > level + 1 || c.hi < level - 2) continue;
    if ((c.night && !night) || (nightOnly && !c.night)) continue;
    const d = Math.hypot(c.x - p.x, c.z - p.z);
    const camp = live.get(c);
    // A cleared camp's respawn is held while the player stands in it.
    if (camp && d < 86 && camp.slots.every(s => !s.mob?.alive) &&
        (d < 16 || camp.slots.some(s => s.respawn > 0 && s.respawn < 9000))) continue;
    const route = gates.nextHop(p.x, p.z, c.x, c.z);
    const sealed = route.path?.some(point => point.lock);
    const offRoute = district !== undefined && district !== c.band;
    const priority = (sealed ? 4 : 0) + (offRoute ? 2 : 0) + (c.lo > level + 1 ? 1 : 0);
    // Do not jump between groups as the character circles a living target.
    const held = kind && previous?.x === c.x && previous.z === c.z && d < 65;
    const walk = held && !sealed ? 0 : route.left;
    if (priority > rank || (priority === rank && walk >= distance)) continue;
    rank = priority;
    distance = walk;
    best = { x: c.x, z: c.z, label: '' };
  }
  return best;
}

/** Outdoor pins name the final destination. Detours change the walk on the
 * atlas, never this range. Interior controls name the current landing. */
export function markerRange(p: RoutePoint & { y: number }, goal: Destination, next: Destination, inside: boolean) {
  const t = inside ? next : goal;
  const rise = inside && t.y !== undefined ? t.y - 2.2 - p.y : 0;
  return Math.hypot(t.x - p.x, t.z - p.z, rise);
}

/** Clockwise from screen up, independent of pitch and camera boom length. */
export function bearing(p: RoutePoint, t: RoutePoint, yaw: number) {
  const x = t.x - p.x, z = t.z - p.z;
  return Math.atan2(x * Math.cos(yaw) - z * Math.sin(yaw), -x * Math.sin(yaw) - z * Math.cos(yaw));
}

/** Choose by walking distance to safety, then keep that lookout through
 * missed turns and incidental fights until its nest has been counted. */
export function scanPost(p: RoutePoint, posts: readonly (readonly number[])[], done: number[], current: number) {
  if (posts[current] && !done.includes(current)) return current;
  let best = -1, distance = Infinity;
  posts.forEach(([x,z], i) => {
    const d = Math.hypot(x - p.x, z - p.z);
    if (!done.includes(i) && d < distance) { best = i; distance = d; }
  });
  return best;
}
export interface Trail {
  points: Array<RoutePoint & { y: number }>;
  goal: Destination;
  next: Destination;
  distance: number;
  rise: number;
  blocked: string;
}
interface Nav {
  trail: Trail | null;
  /** The live objective is the actual machine in front of us. */
  fighter?: boolean;
  pin: Destination | null;
  refresh?: () => void;
  /** Reveal the walking line. True only for a clear stride on the requested bearing. */
  showTurn?: (still: boolean) => boolean;
}
// A session pin belongs to one world. Re-entering a save restores the saved
// quest instead. HUD, minimap, the atlas and the route use one coordinate set.
const registry = new WeakMap<Game, Nav>();
export function navigation(game: Game): Nav {
  let n = registry.get(game);
  if (!n) { n = { trail: null, pin: null }; registry.set(game, n); }
  return n;
}
/** A deliberate look down the next walkable leg. Hand it back as soon
 * as the last threat is gone. Combat.inCombat also covers four seconds
 * after taking damage, when Center would turn back toward a dead foe. */
export function routeLook(g: Game) {
  const { trail: route, pin, fighter } = navigation(g);
  if (!route || !(pin || g.quests.tracked || route.goal.handoff) || route.goal.aim || route.goal.mapOnly || g.hud?.drillAction ||
      g.interior || g.travelling || g.activeCourse || g.cameraRig.cine ||
      g.player.mode || g.player.dead || g.player.rolling || !g.player.controllable ||
      g.bossMob?.alive || g.mobs.finishers?.offer || g.mobs.finishers?.target ||
      g.combat.aiming || g.combat.shooter.ads || g.combat.skiddingRam) return null;
  if (g.mobs.inCombat) {
    // Passing a camp already suspends the combat camera. A Route press
    // should not call the incidental auto-target back onto the screen.
    const c = g.combat;
    if (!g.mobs.campOnly || fighter || c.stance !== 'melee' || c.targetChosen ||
        c.busy || c.counterFraction || !(g.engage.travelling || g.engage.disengaged)) return null;
  }
  const p = g.player.pos, t = route.next;
  return Math.hypot(t.x - p.x, t.z - p.z) > 2.2 ? t : null;
}
export function pin(game: Game, point: Destination | null) {
  const n = navigation(game);
  n.pin = point;
  n.refresh?.();
}
export function gateRule(id: string) {
  if (id === 'service') return 'Reach level 10';
  if (id === 'titan') return 'Clear the Gauntlet and Foreman';
  const e = ELITES.find(e => e.gate === id);
  return e ? 'Defeat ' + e.name : 'Gate sealed';
}
export function trail(game: Game, goal: Destination, next: Destination, steps: Array<RoutePoint & { y?: number }>): Trail {
  const p = game.player.pos;
  let distance = 0, rise = 0, blocked = '';
  const points: Trail['points'] = [{ x: p.x, z: p.z, y: p.y }];
  for (const step of steps) {
    // A waypoint's Y is at marker height; the plotted route runs on the floor.
    const y = step.y !== undefined ? step.y - 2.2 : game.interior ? p.y : game.terrain.h(step.x, step.z);
    const from = points[points.length - 1], dx = step.x - from.x, dz = step.z - from.z;
    const n = game.interior || step.y !== undefined ? 1 : Math.max(1, Math.ceil(Math.hypot(dx, dz) / 5));
    let last = from.y;
    for (let i = 1; i <= n; i++) {
      const h = i === n ? y : game.terrain.h(from.x + dx * i / n, from.z + dz * i / n);
      rise += Math.max(0, h - last);
      distance += Math.hypot(dx / n, h - last, dz / n);
      last = h;
    }
    if (step.lock && !blocked) blocked = gateRule(step.lock);
    points.push({ ...step, y });
  }
  return { points, goal, next, distance, rise, blocked };
}

/** A walker under a raised platform still needs the approach. Find the
 * nearest point in 3D and look ahead only a few steps around a hairpin. */
type WalkStep = { x: number; z: number; h: number };
export function lookoutRoute(p: { x: number; y: number; z: number }, walk: { stations: WalkStep[]; deck: WalkStep }, descending = false) {
  const { stations, deck } = walk;
  let nearest = 0, gap = Infinity;
  for (let i = 0; i < stations.length; i++) {
    const s = stations[i], d = Math.hypot(s.x-p.x, s.z-p.z, (s.h-p.y)*1.4);
    if (d < gap) { gap = d; nearest = i; }
  }
  const onDeck = Math.abs(p.y - deck.h) < 1.4 && Math.abs(p.x - deck.x) < 3.5 && Math.abs(p.z - deck.z) < 3.3;
  const onWalk = gap < 2.8 || onDeck;
  if (descending) {
    const steps: Destination[] = [];
    if (onWalk && stations.length >= 2) {
      const last = stations.length - 1;
      // Aim through the opening in the deck rail before rounding the bend.
      const from = onDeck && p.z < stations[last].z - .6 ? last : nearest - 2;
      for (let i = from; i >= 0; i--) {
        const { x, z, h } = stations[i];
        steps.push({ x, z, y: h + 2.2, label: 'Boardwalk' });
      }
      // Continue along the tangent through the pair of trailhead posts.
      // Turning for the town gate on the first plank catches the right post.
      const [a, b] = stations;
      const len = Math.hypot(a.x-b.x, a.z-b.z);
      const dx = (a.x-b.x)/len, dz = (a.z-b.z)/len;
      if (nearest > 1 || (p.x-a.x)*dx + (p.z-a.z)*dz < 1.6)
        steps.push({ x: a.x + dx*2.8, z: a.z + dz*2.8, label: 'Trailhead' });
    }
    return { onWalk, steps };
  }
  const steps = stations.slice(onWalk ? nearest + 3 : 0)
    .map(({x,z,h}) => ({ x, z, y: h + 2.2, label: 'Boardwalk' }));
  steps.push({ x: deck.x, z: deck.z, y: deck.h + 2.2, label: 'Rock lookout' });
  return { onWalk, steps };
}

/** On these bends the straight line to the next gate cuts across the
 * shoulder. Keep the walk on the road until it has passed the obstacle.
 * Decide against the next gate, not a goal on the other side of a ridge. */
export function roadBend(p: RoutePoint, end: RoutePoint, gates: Router) {
  const { x, z } = p;
  const stable = x > -103 && x < -96 && z > 6 && z < 15;
  const fields = x > 48 && x < 91 && z < -1 && z > -32;
  const docks = x < 120 && z > 150 && z < 180;
  const heights = x > 150 && z >= 80 && z < 167;
  const rivet = x >= 120 && z < -80;
  const slag = x >= 120 && Math.abs(z) < 24;
  if (!stable && !fields && !docks && !heights && !rivet && !slag) return;
  const hop = gates.nextHop(x, z, end.x, end.z);
  let bend: RoutePoint | undefined;
  // The coarse grid misses the gap between the stable and the lamp,
  // sometimes sending a walker a whole block round to the West Gate.
  if (stable && hop.x === -97 && hop.z === 0)
    bend = z > 9.5 ? { x: -96.64, z: 8 } : { x: -98.8, z: 4.2 };
  // Rejoin the main road from the north side of the fields.
  if (fields && hop.x >= 113 && hop.z === 0) bend = { x: 88, z: 4 };
  // Round the mesa on the trail, then clear the west apron before turning.
  if (heights && hop.x === 127 && hop.z === 165) bend = { x: 160, z: 172 };
  if (docks && x > 100 && hop.x < 90 && hop.z < 150) bend = { x: 98, z: 163 };
  // The north trail runs east of the yard machinery in both directions.
  if (rivet && z > -115 && hop.z < -125 && hop.x < 180) bend = { x: 183, z: -118 };
  if (rivet && z < -94 && x < 181 && hop.z >= -87 && hop.x === 185)
    bend = x < 158 && z < -143 ? { x: 165, z: -165 } : { x: 183, z: -118 };
  // Stay on the haul road until the Vault trail forks off.
  if (slag && x < 182 && hop.x > 200 && hop.z > 0 && hop.z < 20) bend = { x: 186, z: -9 };
  if (bend) return { bend, tail: hop.path ?? [end], gate: hop.lock ? gateRule(hop.lock) : hop.label };
}

/** The low quay runs underneath the ramp. Stay on it past the high
 * quay's railing before turning towards the lock controls. */
export function locksRoute(game: Game, goal: Destination): Destination[] {
  const p = game.player.pos;
  if (p.x >= LOCKS.x + 2 || p.z >= 116.8) return [goal];
  const ramp = { x: LOCKS.x - 11.5, label: 'Stairs up' };
  const top = { ...ramp, y: LOCKS.y + 6.2, z: 117.2 };
  const steps: Destination[] = [];
  if (Math.abs(p.x - ramp.x) > 1.9 || p.y - LOCKS.y < (p.z - 108) * .5 - .7)
    steps.push({ ...ramp, y: LOCKS.y + 2.2, z: 106.5 });
  steps.push(top);
  if (goal.x !== ramp.x) steps.push(goal);
  return steps;
}

/** Saved runs re-enter on the winding room floor even after the Crown
 * opens. Retain the actual objective and prepend the missing connections. */
export function workingsRoute(game: Game, goal: Destination): Destination[] {
  const p = game.player.pos, x = p.x - WORKINGS.x, h = p.y - WORKINGS.y;
  const at = (x: number, h: number, z: number, label: string) =>
    ({ x: WORKINGS.x + x, y: WORKINGS.y + h + 2.2, z, label });
  const steps: Destination[] = [];
  if (goal.z < 70 && p.z > 72) {
    if (h < 6) steps.push(at(-8.6, 0, 78.4, 'Hoist'));
    if (p.z > 77 || h < 6) steps.push(at(-8.6, 7, 75, 'Gallery'));
    if (Math.abs(x) > 1.4 || p.z > 77) steps.push(at(0, 7, 74, 'Gallery door'));
    if (goal.z < 66) steps.push(at(0, 7, 69, 'The Benches'));
  }
  if (goal.z < 36 && p.z <= 72 && p.z > 36 && h < 3)
    steps.push(at(3.8, 0, 66.5, 'Ladder'));
  // Approach the bottom of each flight from the open side. Walking
  // diagonally at the upper landing puts the player under the stairs.
  for (const [z, base] of [[62, 7], [53, 10.5], [44, 14]]) {
    if (goal.z >= z || h > base + 3.2) continue;
    if (Math.abs(x + 10.8) > .9 || p.z > z + 8)
      steps.push(at(-10.8, base, z + 7.4, 'Foot of stairs'));
    if (goal.z < z - 1) steps.push(at(-10.8, base + 3.5, z - 1, 'Stairs up'));
  }
  if (goal.z < 34 && p.z > 36) steps.push(at(-4, 17.5, 35.2, 'Crown door'));
  return [...steps, goal];
}

/** Ordered by walk, including platforms which cross the same XZ at different heights.
 * Heights are local to the vault floor. Never give away the logic puzzle's sequence. */
const ASCENT: Array<[number, number, number, string]> = [
  [0, 0, -11, 'Ascent door'], [-7.5, 1.3, -17, 'West steps'],
  [-7.5, 2.6, -23, 'Second step'], [-3.6, 2.9, -24.2, 'Shuttle east'],
  [7.2, 2.9, -24.2, 'East landing'], [7.2, 4.2, -31, 'Lift steps'],
  [7.2, 4.2, -36.2, 'Gallery lift'], [3, 9, -39.5, 'North gallery'],
  [-0.5, 9, -35.4, 'Shuttle south'], [-0.5, 12.6, -14, 'South balcony'],
  [5.5, 12.6, -18, 'Shuttle north'], [3.5, 16, -40, 'Upper landing'],
  [0, 16, -46, 'Exam door'], [0, 16, -74, 'Vault Warden'],
];
export function vaultRoute(game: Game): Destination[] {
  const state = (game as Game & { vault?: { stage: string; reachedGallery?: boolean; looted?: boolean } }).vault;
  const p = game.player.pos, h = p.y - VAULT.y, x = p.x - VAULT.x;
  const at = (x: number, y: number, z: number, label: string) => ({ x: VAULT.x + x, y: VAULT.y + y + 2.2, z, label });
  switch (state?.stage) {
    case 'logic': return [at(0, 0, 46, 'Repeat the lights')];
    case 'combatWait': return [...(p.z >= 30 ? [at(0, 0, 28, 'Open passage')] : []), at(0, 0, 17, 'Combat hall')];
    case 'combat': return [];
    case 'ascent':
    case 'bossWait': {
      const route = ASCENT.map(r => at(...r));
      // The fixed ledges are wider than the waypoint's arrival circle.
      // A retry can also put Rook right on a takeoff edge.
      const onLedge = (x0: number, x1: number, z0: number, z1: number, height: number) =>
        x >= x0 && x <= x1 && p.z >= z0 && p.z <= z1 && Math.abs(h - height) < .13;
      if (onLedge(-9.5, -5.5, -19.5, -15.5, 1.3)) return route.slice(2);
      if (onLedge(-9.5, -5.5, -25.5, -21, 2.6)) return route.slice(3);
      if (onLedge(...EAST_LANDING)) return route.slice(5);
      if (onLedge(...LIFT_STEP)) return route.slice(6);
      if (state.reachedGallery && h < 12.2) {
        // The express deck and the southbound shuttle are separated by
        // open shaft. Step north first, then cross on the gallery floor.
        const aboard = h > .15 && x >= -9.5 && x <= -5.5 && p.z > -37.5 && p.z <= -33.8;
        if (h < 8.4 || aboard || (x < -2.5 && p.z <= -37.5)) {
          const steps = [at(-.5, 9, -39, 'Shuttle approach'), ...route.slice(8)];
          if (h < 8.4 || aboard) steps.unshift(at(-7.5, 9, -39.5, 'North gallery'));
          if (h < 8.4 && !aboard) steps.unshift(at(-7.5, .3, -35.6, 'Express lift'));
          if (p.z >= -11) steps.unshift(route[0]);
          return steps;
        }
      }
      // The shaft crosses itself. On a moving deck, the nearest static
      // landing is often the departure point, several metres behind us.
      if (h >= 15.6 && p.z <= -38.4) {
        if (p.z < -45) return route.slice(13);
        if (p.z > -42 && Math.abs(x) > 2)
          return [at(0, 16, -40.5, 'Exam approach'), ...route.slice(12)];
        return route.slice(12);
      }
      if (h >= 12.2 && x > 1.8 && p.z < -16.1) return route.slice(11);
      if (h >= 12.2 && p.z >= -16.1) return route.slice(10);
      if (h >= 8.6 && Math.abs(x + .5) < 2 && p.z > -37.4) return route.slice(9);
      if (h >= 8.6 && p.z <= -37.4) return route.slice(8);
      if (h >= 4 && x > 5 && p.z < -34.5) return route.slice(7);
      if (h >= 2.5 && h < 4 && x > -5.4 && x < 5 && Math.abs(p.z + 24.2) < 2) return route.slice(4);
      let best = 0, gap = Infinity;
      for (let i = 0; i < ASCENT.length; i++) {
        const [a, b, c] = ASCENT[i];
        if (b > h + 1.75) continue;
        const d = Math.hypot(a - x, (b - h) * 3, c - p.z);
        if (d < gap) { best = i; gap = d; }
      }
      if (gap < 2 || (best === 0 && p.z < -13)) best++;
      return route.slice(Math.min(best, route.length - 1));
    }
    case 'done': return [at(0, 16, -83.5, 'Return to the surface')];
    default: return [];
  }
}
