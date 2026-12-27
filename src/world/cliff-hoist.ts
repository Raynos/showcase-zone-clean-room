import type { Game } from '../game';
import type { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import { WORKINGS_MOUTH } from './layout';

const iron = { color: 0x3d4850, layer: T.METAL, col: false };
const copper = { ...iron, color: 0xbd8051, layer: T.TILE };
const bearing = { ...iron, color: 0xdcab63, layer: T.BRASS };
const oak = { ...iron, color: 0x78503b, layer: T.TIMBER };

// Socketed cheek plates take the axle into the stone. The two falls of
// the rope sit behind the flange, tangent to the wheel. One ends on the
// sill and the other terminates on a guided counterweight.
function tackle(g: Geo, r: number, drop: number) {
  const axle: [number, number, number] = [Math.PI / 2, 0, 0];
  const foot = -drop + .28;
  g.box(2 * r + .22, .33, .31, { ...oak, at: [0, foot, 0] });
  g.box(2 * r + .16, .27, .34, { ...iron, at: [0, r + .08, 0] });
  for (const side of [-1, 1]) {
    g.box(.135, r - foot, .19, { ...iron, at: [side * r, (foot + r) / 2, 0] });
    g.beam([side * r, r, 0], [0, 0, 0], .24, .19, oak);
    g.box(.26, .3, .38, { ...copper, at: [side * r, foot, .015] });
    const end = side === 1 ? foot : foot + 1.37;
    g.box(.063, -end, .063, { ...bearing, at: [side * r, end / 2, .185] });
  }
  g.box(.66, 1.1, .21, { ...iron, at: [-r, foot + .84, .132] });
  for (const h of [.38, .82, 1.26])
    g.box(.73, .13, .24, { ...copper, at: [-r, foot + h, .14] });

  // A recessed drum, rim and six cast spokes.
  g.cyl(r, r, .14, 18, { ...iron, at: [0, 0, .122], rot: axle });
  g.torus(r, .091, 5, 18, { ...copper, at: [0, 0, .206] });
  for (let i = 0; i < 3; i++)
    g.box(.157, r * 2, .074, { ...copper, at: [0, 0, .218], rot: [0, 0, .23 + i * Math.PI / 3] });
  g.torus(r * .76, .03, 3, 16, { ...bearing, at: [0, 0, .25] });
  g.cyl(.31, .36, .18, 10, { ...iron, at: [0, 0, .206], rot: axle });
  g.cyl(.173, .18, .064, 8, { ...bearing, at: [0, 0, .312], rot: axle });
}

export function cliffHoist({ chunks }: Game) {
  const g = chunks.solid(130, 91), saved = g.trim;
  const { bench, y } = WORKINGS_MOUTH;
  g.trim = true;
  // Keep off both playable faces, the gate above the ladder and the
  // pair of blue plumb lines on the exposed corner of the lower bench.
  g.group(() => {
    g.at(131, bench - 1.2, 92.93, Math.PI / 2, () => tackle(g, .735, 6.73));
    g.box(.25, 7.92, .25, { ...oak, at: [130.95, bench - 4.12, 93.96] });
    for (const h of [.31, 4.37, 7.73]) {
      g.box(.35, .32, .37, { ...iron, at: [130.98, bench - h, 93.98] });
      g.beam([130.99, bench - h, 94], [129.96, bench - h, 94], .2, .18, copper);
    }
  });
  g.group(() => g.at(127.5, y - 2.68, 88.67, Math.PI / 2, () => tackle(g, 1.39, y - 2.68 - bench)));
  g.trim = saved;
}
