import type { Vector3 } from 'three';
import type { Swing } from '../data/moves';
import type { Hittable } from './combat';
import type { Mob } from './mobs';

export interface QueuedCut {
  yaw: number | null;
  target: Hittable | null;
}

/** The same world-space direction as a roll, including during stun when
 * Player.moveHeading is null. A centred stick has no preferred direction. */
export function pressHeading(forward: Vector3, x: number, y: number): number | null {
  if (Math.hypot(x, y) < .1) return null;
  return Math.atan2(forward.x * y - forward.z * x, forward.z * y + forward.x * x);
}

/** Reach is measured to the skin. Ranking uses the authored hit shape
 * and the slide available now. Contact still checks the actual end pose. */
export function slideLimit(s: Swing) { return Math.max(3, s.step); }
export function swingReach(s: Swing, level: number, grounded: boolean) {
  return s.range + (s.burst ?? (s.line ? level * .8 : 0)) + (grounded ? slideLimit(s) : 0);
}

export function inMeleeHeight(p: Vector3, h: Hittable) {
  return Math.abs(h.pos.y - p.y) <= 2.6 + h.height * .5;
}

export function availableForSwing(h: Hittable) {
  const m = h as Partial<Mob>;
  return h.alive && h.targetable && m.state !== 'spawn' && !m.invuln && m.rig?.root.visible !== false;
}

export function withinStep(p: Vector3, h: Hittable, reach: number) {
  return Math.hypot(h.pos.x - p.x, h.pos.z - p.z) - h.radius <= reach &&
    inMeleeHeight(p, h) && availableForSwing(h);
}
