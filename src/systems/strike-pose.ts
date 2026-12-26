import type { Swing } from '../data/moves';
import type { HumanAction } from '../entities/humanoid/types';

/**
 * Where the edge passes through the centre of each authored stroke in anim.ts.
 * Time is a clip fraction. Height is the natural contact above the feet, gap
 * the distance the planted foot should leave to the *surface* of the robot.
 * Ranges in moves.ts include the wake of the blade and the reach of a skill.
 */
interface Stroke { time: number; height: number; gap: number }
const strokes: Partial<Record<NonNullable<HumanAction>, Stroke>> = {
  sword1:       { time:.371, height:1.16, gap:1.02 },
  sword2:       { time:.364, height:1.20, gap:.94 },
  sword3:       { time:.416, height:.99, gap:1.04 },
  swordHeavy:   { time:.420, height:1.00, gap:1.08 },
  swordBreaker: { time:.440, height:1.14, gap:1.08 },
  swordRise:    { time:.334, height:1.12, gap:1.02 },
  swordSweep:   { time:.398, height:1.00, gap:1.10 },
  spear1:       { time:.320, height:.94, gap:1.62 },
  spear2:       { time:.320, height:.63, gap:1.46 },
  spear3:       { time:.388, height:.90, gap:1.36 },
  spearHeavy:   { time:.400, height:.85, gap:1.88 },
};
export function stroke(s: Swing) { return s.anim ? strokes[s.anim] : undefined; }

/** The hit and its hold always see the same pose, even if one long frame
 * passed the instant of contact. Combat time and the combo window stay intact. */
export function strokeTime(s: Swing, t: number, hold: boolean) {
  const at = s.hitAt, peak = stroke(s)?.time ?? at;
  if (hold) return peak;
  const start = s.from ?? s.holdAt ?? 0;
  if (t < at) return start + (t - start) * (peak - start) / (at - start);
  return Math.min(1, peak + (t - at) * (1 - peak) / (1 - at));
}

/** Aim through the chest of a low machine, or up into a flying one. The
 * motion comes from the waist, with both hands staying on the weapon. */
export function strokePitch(s: Swing, y: number, distance: number) {
  const pose = stroke(s);
  if (!pose) return 0;
  const lever = Math.max(.9, Math.min(pose.gap + .38, distance));
  return Math.max(-.32, Math.min(.64, Math.atan2(pose.height - y, lever)));
}
