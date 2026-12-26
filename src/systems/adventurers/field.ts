import { CAMPS, ELITES } from '../../data/enemies';
import { OUTPOSTS } from '../../data/outposts';
import { STATIONS } from '../../data/shift';
import type { Game } from '../../game';
import { BAND_GATES, GAUNTLET, TITAN_GATE, VAULT_PORTAL, roadDist } from '../../world/layout';
import { TRAILS } from '../drops/trails';

export function forbidden(x: number, z: number) {
  return (Math.abs(x - GAUNTLET.x) < 46 && Math.abs(z - GAUNTLET.z) < 20) || Math.hypot(x - TITAN_GATE.x, z - TITAN_GATE.z) < 24;
}

// Both ends and the step back were walked against the built world. A random
// point on a camp perimeter often puts somebody inside a shed or on a prop.
// Entries give the fighter's mark and the offset to a ranged opponent.
// Melee uses the near half of the same strip. Indexed by band.
export const CLEARINGS: [x: number, z: number, dx: number, dz: number][][] = [
  [],
  [[79,45,7,4], [68,-42,6,-5], [91,14,1,8], [50,-51,-8,-1], [75,-62,-2,8]],
  [[29,144,-8,1], [68,201,7,-3]],
  [[167,182,8,-1], [220,147,6,-5], [190,182,8,2], [146,203,7,3], [154,129,-7,-4]],
  [[187,45,7,4], [169,35,4,-7], [201,-40,0,-8], [138,8,-6,5], [177,-40,2,-8], [137,-32,-3,-7]],
  [[174,-129,-4,-7], [166,-174,-3,-7], [159,-158,-5,6], [169,-145,-5,-6]],
  [[84,-150,0,8], [89,-171,3,-7], [38,-141,1,-8], [56,-113,2,8]],
];

/** For variable drop and lookout positions, after the first physics step. */
export function openField(g: Game, x: number, z: number, margin: number) {
  const t = g.terrain;
  return x > 19 && x < 237 && Math.abs(z) < 237 && !forbidden(x, z) &&
    roadDist(x, z) >= margin && Math.hypot(x - VAULT_PORTAL.x, z - VAULT_PORTAL.z) > 17 &&
    !BAND_GATES.some(g => Math.hypot(g.x - x, g.z - z) < 16) &&
    !OUTPOSTS.some(o => Math.hypot(o.x - x, o.z - z) < o.safe + margin) &&
    !TRAILS.some(t => t.path.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 64)) &&
    !ELITES.some(e => Math.hypot(e.x - x, e.z - z) < 20) &&
    !STATIONS.some(s => Math.hypot(s.x - x, s.z - z) < 7) &&
    !CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < c.r + margin) &&
    t.slope(x, z) < .3 && t.reachable(x, z) && g.ground.isOpen(x, t.h(x, z) + .04, z);
}

type Point = [number, number];
// The road artwork curves between its control points. A straight chord
// crosses the dock pilings, equipment and drainage channel. These bends
// also work in reverse and don't change which graph node a camp uses.
const bends: [Point, Point, ...Point[]][] = [
  [[58, 120], [72, 158], [64, 139.5]],
  [[182, -125], [165, -165], [172, -151.5]],
  [[165, -165], [120, -165], [149.5, -164]],
  [[84, -160], [50, -140], [72, -139], [67, -138.5]],
  [[68, 201], [72, 158], [67.5, 190], [67.5, 186]],
  [[190, 182], [160, 172], [185, 177]],
  [[154, 129], [190, 150], [155, 135.5]],
  [[201, -40], [192, -45], [196, -41.5]],
  [[137, -32], [150, -3], [145.5, -18.5]],
  [[159, -158], [165, -165], [159.5, -163.5]],
];

export function followBends(x: number, z: number, route: Point[]) {
  for (let i = 0; i < route.length; i++) {
    const [u, v] = route[i];
    if (x > 10 && u > 10) for (const bend of bends) {
      const [[ax, az], [bx, bz]] = bend;
      const forward = x === ax && z === az && u === bx && v === bz;
      const reverse = x === bx && z === bz && u === ax && v === az;
      if (!forward && !reverse) continue;
      const via = bend.slice(2);
      route.splice(i, 0, ...(forward ? via : via.reverse()));
      i += via.length;
      break;
    }
    x = u; z = v;
  }
  return route;
}
