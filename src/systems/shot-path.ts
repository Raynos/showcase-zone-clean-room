import { Vector3 } from 'three';
import type { Game } from '../game';
import type { GunDef } from '../data/moves';
import { cast, launchDir, type RayHit } from './ballistics';

const chest = new Vector3(), dir = new Vector3(), velocity = new Vector3(), start = new Vector3(), end = new Vector3();

/** A weapon can poke right through a thin wall. Keep the shot on the near
 * side, aimed into the obstruction. All shots still spend their round. */
export function muzzleCover(g: Game, muzzle: Vector3): RayHit | null {
  chest.copy(g.player.pos).y += 1.35;
  const length = dir.subVectors(muzzle, chest).length();
  if (length < .001) return null;
  const wall = g.physics.raycast(chest, dir.divideScalar(length), length);
  if (!wall) return null;
  muzzle.copy(chest).addScaledVector(dir, Math.max(0, wall.dist - .02));
  return { h: null, zone: null, t: wall.dist, point: wall.point.clone(), normal: wall.normal.clone(), miss: false };
}

/** First obstruction along the rifle barrel's line to the camera hit.
 * Include both ends, even at contact range. A casing in front of the
 * intended weak point is still armour, even on the same robot. */
export function rifleBlock(g: Game, muzzle: Vector3, sight: RayHit, precise: true | 'mesh'): RayHit | null {
  const length = dir.subVectors(sight.point, muzzle).length();
  if (length < .001) return null;
  const b = cast(g, muzzle, dir.divideScalar(length), length + .001, { precise })[0];
  if (b.miss || b.t > length) return null;
  if (!b.h) return b;
  if (b.h === sight.h) {
    if (!sight.zone || b.zone === sight.zone) return null;
    b.zone = null;
  }
  return b;
}

/** Preview cover along a zero-spread arrow or bolt. Only the projectile
 * simulation decides hits. No leading a moving target or correcting drop.
 * Within zero, 0.1 s chords stay within 12 mm of a bow's low arc. */
export function projectileBlock(g: Game, muzzle: Vector3, sight: RayHit, gun: GunDef, speed: number): RayHit | null {
  launchDir(muzzle, sight.point, speed, gun.grav, gun.zero, velocity).multiplyScalar(speed);
  const distance = Math.hypot(sight.point.x - muzzle.x, sight.point.z - muzzle.z);
  const flight = distance < .001 ? muzzle.distanceTo(sight.point) / speed : distance / Math.hypot(velocity.x, velocity.z);
  const steps = Math.min(8, Math.max(1, Math.ceil(flight / .1)));
  start.copy(muzzle);
  for (let n = 1; n <= steps; n++) {
    const t = flight * n / steps;
    end.copy(muzzle).addScaledVector(velocity, t).y -= gun.grav * t * t * .5;
    const length = dir.subVectors(end, start).length();
    if (length < .001) break;
    const b = cast(g, start, dir.divideScalar(length), length, { radius: .04 })[0];
    if (!b.miss) {
      // Same graze allowance as Combat.updateShots.
      if (b.h === sight.h && b.point.distanceTo(sight.point) < .7) return null;
      return b;
    }
    start.copy(end);
  }
  return null;
}
