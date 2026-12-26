/** All the marks belong to the same broken span. The actor, the timber,
 * the physical deck and the two work prompts use the same pivot. */
export const SPAN = { x: 71, z: 144, hinge: -3.15, height: 2.32, shoe: 72.35, track: -1.36 };
export const HOB = { x: 71.55, z: 143.4 };
export const LANDING = { x: 71.85, z: 141.67 };
export const CLEAR = { x: 75.13, z: 142.14 };
export const SAVE_HOB = {
  cast: .34, catch: .73, leave: .98, land: 1.65, release: 1.99, clear: 2.96,
};
export const DRIVE = { first:.31, second:.79, rest:1.24 };
export const spanHeight = (x: number, pitch: number) =>
  SPAN.height + (x - SPAN.x - SPAN.hinge) * Math.tan(pitch);

/** A short push off a ledge. The pose needs the velocity and landing clock
 * as well as the root path so the feet and shoulders absorb the fall. */
export function catchPath(t: number, high: number, ground: number) {
  const dt = SAVE_HOB.land - SAVE_HOB.leave;
  const elapsed = Math.max(0, Math.min(t - SAVE_HOB.leave, dt));
  const k = elapsed / dt, launch = (ground - high) / dt + 4.905 * dt;
  const flying = t >= SAVE_HOB.leave && t < SAVE_HOB.land;
  return {
    x: HOB.x + (LANDING.x - HOB.x)*k,
    z: HOB.z + (LANDING.z - HOB.z)*k,
    y: high + (launch - 4.905*elapsed)*elapsed,
    vy: flying ? launch - 9.81*elapsed : 0,
    landT: t < SAVE_HOB.land ? 9 : t - SAVE_HOB.land, flying,
  };
}
