import * as THREE from 'three';
import { Rng } from '../core/util';
import type { Game } from '../game';
import { T } from '../gfx/textures';
import { jointBlock, mixHex } from './flora';
import { HALF } from './layout';
import { beyondH } from './vista/beyond';

/**
 * Outcrops on the Slagworks' east wall: beds of jointed rock standing proud of the face, course over course.
 *
 * The wall is the zone's rim and the mountain behind it, 70 degrees and steeper, and from the works floor it
 * was one surface with a painted grain. A face that size wants a middle scale: ledges that take the light on
 * top and hold shade beneath. Each outcrop is a long block lying on the strike with shorter ones broken off
 * beside it, its top on the same bedding line as the painted shelves (terrain.ts), so paint and stone agree.
 *
 * None of it can be stood on: an outcrop is only set where the ground is out of a player's reach, or beyond
 * the zone's edge altogether, so it has no collider.
 */
const BED = 11, LIP = 0.88;
const Z0 = -30, Z1 = 150, X0 = 206, X1 = 318;
const STONE = [0x7a8088, 0x6f757e, 0x848990, 0x777c80];

export function build(game: Game) {
  const t = game.terrain, r = new Rng(9091);
  const H = (x: number, z: number) => (Math.abs(x) < HALF - 1 && Math.abs(z) < HALF - 1 ? t.h(x, z) : beyondH(x, z));
  const strike = (x: number, z: number) => 2.6 * Math.sin(x * 0.021 + z * 0.013) + 3.1 * Math.sin(z * 0.017 - x * 0.009);
  const size = new THREE.Vector3();
  let n = 0;
  for (let z = Z0; z <= Z1; z += r.range(7, 12)) {
    // walk up the wall from its foot; at each bedding line it crosses on a steep face, an outcrop may stand
    let last = -1e9;
    for (let x = X0; x < X1; x += 1) {
      const y = H(x, z), y1 = H(x + 1, z);
      if (y1 - y < 0.9) continue;                                   // only on a face (42 degrees and up)
      const s = strike(x, z), q = Math.floor((y1 - s) / BED - LIP), lip = (q + LIP) * BED + s;
      if (lip < y || lip > y1 || lip - last < BED * 0.7 || lip < 9) continue;
      if (H(x + 6, z) < lip + 3) continue;                          // not on a crest: the wall must go on up behind it
      last = lip;
      if (r.next() > 0.62) continue;
      const px = x + (lip - y) / (y1 - y);
      if (px < HALF - 1 && t.reachable(px, z)) continue;
      // near ground a player walks, only a bed well over their head
      if (px < HALF - 1 && (t.reachable(px - 6, z) || t.reachable(px - 3, z - 5) || t.reachable(px - 3, z + 5)) && lip - H(px - 6, z) < 10) continue;
      const far = px > HALF ? 1.25 : 1, len0 = r.range(10, 20) * far;
      // the hill must be there at both ends of the block, or it hangs in the air off a flank
      let len = len0;
      while (len > 5 && (H(px + 2, z - len * 0.45) < lip - 1.5 || H(px + 2, z + len * 0.45) < lip - 1.5)) len *= 0.7;
      if (len <= 5) continue;
      const tall = r.range(4.2, 6.8) * far, deep = r.range(6, 8.5) * far;
      const g = game.chunks.solid(Math.min(px, HALF - 2), z), yaw = -Math.PI / 2 + r.range(-0.1, 0.1), dip = r.range(-0.04, 0.04);
      g.mat(STONE[0], T.ROCK).uvScale(0.16).sway(0);
      // half the block is inside the hill
      g.at(px + deep * 0.1, lip - tall * 0.92, z, yaw, () => {
        const pieces = r.int(1, 3);
        for (let i = 0; i <= pieces; i++) {
          const main = i === 0, k = main ? 1 : r.range(0.38, 0.62), off = main ? 0 : (i % 2 ? 1 : -1) * len * r.range(0.42, 0.6);
          size.set(len * k, tall * (main ? 1 : r.range(0.55, 0.85)), deep * (main ? 1 : r.range(0.6, 0.9)));
          g.add(jointBlock(r.int(0, 15)), {
            at: [off, main ? 0 : -tall * r.range(0.05, 0.3), main ? 0 : deep * r.range(0, 0.12)],
            rot: [dip + r.range(-0.03, 0.03), r.range(-0.12, 0.12), r.range(-0.03, 0.03)],
            color: mixHex(r.pick(STONE), 0x62676e, r.range(0, 0.3)), grad: 0.72, col: 'none',
          }, size);
          n++;
        }
      });
    }
  }
  STRATA.blocks = n;
}
/** what the last build set down */
export const STRATA = { blocks: 0 };
