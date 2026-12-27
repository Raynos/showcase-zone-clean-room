import { clamp } from '../core/util';

// Split jaws follow automatic picks. The jaws close and the brass pointer
// seats when the player chooses a target. Leave the centre free for tells.
function jaws(kind: string, sides: string, marks: string) {
  return `<g class="${kind}">
    <path d="${sides} ${marks}" stroke="#130f0a" stroke-width="6"/>
    <path d="${sides}" stroke="#fff5c6" stroke-width="2.4"/>
    <path d="${marks}" stroke="#ffbc42" stroke-width="3.2"/>
  </g>`;
}

export const meleeSight = `<svg aria-hidden="true" viewBox="0 0 64 64" width="64" height="64" fill="none" stroke-linecap="round" stroke-linejoin="round">
  ${jaws('auto', 'M14 16L7 23V29 M7 35V41L14 48 M50 16L57 23V29 M57 35V41L50 48', 'M4 32H13 M51 32H60')}
  ${jaws('manual', 'M14 15L7 26V38L14 49 M50 15L57 26V38L50 49', 'M5 32H12 M52 32H59 M25 6L32 12L39 6')}
</svg>`;

/** Project the target in CSS pixels. Keep the strokes legible at the back
 * of a pack and cap the span when the camera is up against a wall. */
export function meleeScale(size: number, depth: number, projectionY: number, w: number, h: number) {
  const focal = h * projectionY / 2;
  return clamp(size * 1.68 * focal / depth, 46, Math.min(84, Math.min(w, h) * .2)) / 64;
}
