import type { Game } from '../game';

// Park the load in sight of the yardmaster. The last frame of the theft
// and the first free step share this spot, on the clear side of the basin.
export const PICKUP = { x: -32, z: 7.6 };
export const RUN_OUT = 5.27;
export const CHASE_START = PICKUP.x + RUN_OUT - .77;

/** Tangent to the south apron, then bend gradually into the arch. */
export function courierLane(x: number) {
  const u = Math.max(0, Math.min(1, (x + 21) / 21));
  return PICKUP.z + (1 - PICKUP.z) * u * u * (3 - 2 * u);
}

/** A film can be queued when leaving the game. Never reset the heading
 * on a late replay, another side of town, a mount or a completed pursuit. */
export function chaseHeading(g: Game) {
  const p = g.player;
  if (p.mode || g.interior || g.state.d.quests.q_welcome?.state !== 'active' ||
      g.state.flag('shift_trail') || Math.hypot(p.pos.x + 35.6, p.pos.z - 3.6) > 5) return;
  // Aim just outside the fountain's lip. Forward from either shoulder of
  // Odell clears the projecting spouts before the first change of heading.
  return Math.atan2(-22 - p.pos.x, 8 - p.pos.z);
}

/** Keep the box and both lifting arms clear while the film owns the lens.
 * Street workers keep walking, so they emerge on time when play resumes. */
export function inCourierShot(x: number, z: number) {
  return x > PICKUP.x - 2 && x < CHASE_START + 1.3 && z > PICKUP.z - 1.2 && z < PICKUP.z + 4;
}
