import type { Geo } from '../../gfx/geo';
import { T } from '../../gfx/textures';
import { ASHLAR, BRASS, CHALK, IRON, OAK, OXIDE, VERDIGRIS, sheave } from '../west/millwork';
import { pixelText } from '../props';

const casting = { color: VERDIGRIS, layer: T.METAL, uvScale: 0.56, col: 'none' } as const;
const iron = { color: IRON, layer: T.METAL, uvScale: 0.65, col: 'none' } as const;
const stone = { color: ASHLAR, layer: T.FREESTONE, uvScale: 0.48, col: true } as const;
const brass = { color: BRASS, layer: T.BRASS, col: 'none' } as const;
const faceZ: [number, number, number] = [Math.PI / 2, 0, 0];

/** A fly press with a fixed buck below the tool and an eccentric connecting rod above it.
 * The work enters the throat from the right. The flywheel and crank share a shaft along Z. */
export function rivetPress(g: Geo) {
  g.box(2.16, 0.28, 1.26, { at: [0, 0.14, 0], ...stone });
  g.box(1.96, 0.16, 1.07, { at: [0, 0.36, 0], ...iron, bevel: 0.04 });
  g.box(1.39, 0.49, 0.85, { at: [-0.08, 0.685, 0], ...casting, bevel: 0.1 });
  g.beam([-0.61, 0.48, 0], [-0.72, 2.9, 0], 0.66, 0.59, { ...casting, bevel: 0.07 });
  g.beam([-0.74, 2.68, 0], [-0.34, 3.04, 0], 0.63, 0.62, casting);
  g.box(1.24, 0.56, 0.66, { at: [0.09, 2.99, 0], ...casting, bevel: 0.10 });
  g.box(0.48, 0.72, 0.56, { at: [0.53, 2.66, 0], ...casting, bevel: 0.06 });
  g.colBox(0.68, 2.42, 0.67, { at: [-0.62, 1.65, 0] });
  g.colBox(1.39, 0.68, 0.85, { at: [-0.08, 0.62, 0] });

  g.cylUp(0.20, 0.32, 0.36, 10, { at: [0.51, 0.93, 0], ...iron });
  g.box(0.67, 0.11, 0.59, { at: [0.51, 1.345, 0], ...iron });
  g.box(1.03, 0.065, 0.44, { at: [0.66, 1.432, 0], color: OXIDE, layer: T.PLATE, col: 'none' });
  for (const x of [0.81, 1.04]) g.cylUp(0.055, 0.076, 0.034, 8, { at: [x, 1.465, 0], ...brass });
  g.cylUp(0.13, 0.085, 0.20, 10, { at: [0.51, 1.54, 0], ...iron });
  g.cylUp(0.15, 0.15, 0.78, 12, { at: [0.51, 1.74, 0], ...brass });
  g.cyl(0.13, 0.13, 1.52, 12, { at: [-0.53, 2.93, 0], rot: faceZ, ...iron });
  g.at(-0.53, 2.93, 0.62, 0, () => sheave(g, 0.85));
  g.cyl(0.39, 0.39, 0.13, 12, { at: [-0.53, 2.93, -0.47], rot: faceZ, ...casting });
  g.beam([-0.28, 3.07, -0.57], [0.51, 2.13, -0.57], 0.12, 0.09, brass);
  g.cyl(0.072, 0.072, 0.64, 8, { at: [0.51, 2.13, -0.29], rot: faceZ, ...iron });
  for (const x of [-0.81, 0.81]) for (const z of [-0.43, 0.43])
    g.cylUp(0.08, 0.08, 0.06, 6, { at: [x, 0.44, z], ...brass });
}

/** Separate batches of long headed blanks on a timber spill rack. */
export function rivetStock(g: Geo) {
  for (const x of [-0.74, 0.74]) {
    g.box(0.23, 0.24, 1.17, { at: [x, 0.12, 0], color: OAK, layer: T.TIMBER, col: 'none' });
    for (const z of [-0.55, 0.55]) g.box(0.14, 0.61, 0.11, { at: [x, 0.355, z], ...iron });
  }
  for (let tier = 0; tier < 2; tier++) for (let i = 0; i < 4 - tier; i++) {
    const z = (i - 1.5 + tier * 0.5) * 0.22, y = 0.35 + tier * 0.19;
    g.cyl(0.11, 0.11, 2.0, 10, { at: [0, y, z], rot: [0, 0, Math.PI / 2], ...iron });
    const side = (i + tier) % 2 ? 1 : -1;
    g.cyl(0.15, 0.15, 0.09, 10, { at: [side * 1.04, y, z], rot: [0, 0, Math.PI / 2], ...casting });
  }
  g.colBox(2.08, 0.63, 1.16, { at: [0, 0.315, 0] });
}

/** Shelter over the fitters' ledger. Two timber brackets cantilever the eave over the bench. */
export function benchShelter(g: Geo) {
  for (const x of [-1.52, 1.52]) {
    g.box(0.48, 0.35, 0.48, { at: [x, 0.175, -0.66], ...stone });
    g.box(0.18, 2.36, 0.18, { at: [x, 1.53, -0.66], color: OAK, layer: T.TIMBER, col: true });
    g.beam([x, 1.7, -0.66], [x, 2.53, 0.61], 0.11, 0.16, iron);
    g.beam([x, 2.75, -0.94], [x, 2.48, 0.91], 0.16, 0.16, iron);
  }
  g.box(3.5, 0.09, 1.95, { at: [0, 2.70, -0.02], rot: [0.145, 0, 0], color: VERDIGRIS, layer: T.ROOF, col: 'none' });
  g.box(3.24, 0.31, 0.13, { at: [0, 2.41, 0.88], color: OAK, layer: T.TIMBER, col: 'none' });
  g.at(0, 2.40, 0.952, 0, () => pixelText(g, 'FITTERS', 0.035, { color: CHALK }));
}
