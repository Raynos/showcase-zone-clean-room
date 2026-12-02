import type { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import { cloth, pixelText } from './props';

/**
 * Court III's own masonry. Both pieces are built in a frame on a wall line: x runs along the wall,
 * z points out of the wall toward the viewer, and y = 0.6 is the court floor.
 *
 * `court3Threshold` faces Court II on the door between the courts: the way in to the final wave.
 * `court3Backdrop` stands on the far west wall, the first thing seen through that door.
 */
const FLOOR = 0.6, WALL_TOP = 6.6;
const STONE = { color: 0xc9bea6, layer: T.FREESTONE, uvScale: 0.42 } as const;
const STONE_D = { color: 0xa99f89, layer: T.FREESTONE, uvScale: 0.42 } as const;
const IRON = { color: 0x3f4039, layer: T.METAL, col: 'none' } as const;
const BRASS = { color: 0xb0905a, layer: T.BRASS, col: 'none' } as const;
const CRIMSON = 0x7a3328, GOLD = 0xc1a16c;

/** A round arch of separate voussoirs in the XY plane, centred on (0, y), `depth` thick about z. */
function voussoirs(g: Geo, y: number, r0: number, r1: number, n: number, depth: number, z: number, key = 0.35) {
  for (let i = 0; i < n; i++) {
    const a = (i + 0.02) * Math.PI / n, b = (i + 0.98) * Math.PI / n, mid = i === (n - 1) / 2;
    const p = (t: number, r: number): [number, number] => [Math.cos(t) * r, y + Math.sin(t) * r];
    const out = mid ? r1 + key : r1;
    g.extrude([p(a, r0), p(a, out), p(b, out), p(b, r0)], mid ? depth + 0.16 : depth, { at: [0, 0, z], ...(i % 2 ? STONE_D : STONE), col: 'none' });
  }
}

/** A pier of coursed ashlar on a plinth with a moulded cap. */
function pier(g: Geo, x: number, z: number, w: number, d: number, top: number) {
  g.box(w + 0.3, 0.5, d + 0.3, { at: [x, FLOOR + 0.25, z], ...STONE_D, bevel: 0.05, col: 'none' });
  const n = Math.round((top - FLOOR - 0.5) / 0.74), h = (top - FLOOR - 0.5) / n;
  for (let i = 0; i < n; i++) g.box(w - (i % 2 ? 0.05 : 0), h - 0.03, d - (i % 2 ? 0.05 : 0), { at: [x, FLOOR + 0.5 + h * (i + 0.5), z], ...(i % 2 ? STONE_D : STONE), bevel: 0.03, col: 'none' });
  g.box(w + 0.26, 0.26, d + 0.26, { at: [x, top + 0.13, z], ...STONE, bevel: 0.05, col: 'none' });
  g.colBox(w, top - FLOOR, d, { at: [x, (top + FLOOR) / 2, z] });
}

function brazier(g: Geo, x: number, y: number, z: number) {
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5; g.tube([[x + Math.cos(a) * 0.36, y, z + Math.sin(a) * 0.36], [x + Math.cos(a) * 0.2, y + 0.95, z + Math.sin(a) * 0.2]], 0.035, 4, { curve: false, div: 1, ...IRON }); }
  g.cyl(0.46, 0.24, 0.34, 10, { at: [x, y + 1.1, z], ...IRON });
  g.torus(0.46, 0.035, 4, 12, { at: [x, y + 1.27, z], rot: [Math.PI / 2, 0, 0], ...IRON });
  g.sphere(0.33, 8, 5, { at: [x, y + 1.24, z], color: 0xe08a45, emit: 0.9, col: 'none' });
}

/** The gateway into the final court: ashlar piers, a keyed arch over the portcullis, banners and a brass sill. */
export function court3Threshold(g: Geo) {
  const half = 2.5, px = half + 0.95, z = 1.02;
  for (const s of [-1, 1]) {
    pier(g, s * px, z, 1.2, 1.0, WALL_TOP);
    // impost block the arch springs from, and the banner hung on the pier's face
    g.box(1.34, 0.4, 1.14, { at: [s * px, WALL_TOP + 0.46, z], ...STONE_D, bevel: 0.04, col: 'none' });
    g.box(0.9, 0.07, 0.07, { at: [s * px, 5.72, z + 0.6], ...IRON });
    g.at(s * px, 5.68, z + 0.6, 0, () => cloth(g, 3.1, 0.8, CRIMSON, 'banner', 0.08, GOLD));
  }
  voussoirs(g, WALL_TOP + 0.66, half + 0.34, half + 1.5, 11, 0.9, z);
  // the court's number cut in brass on the keystone
  g.box(1.3, 0.62, 0.06, { at: [0, WALL_TOP + 0.66 + half + 1.12, z + 0.56], ...BRASS, bevel: 0.02 });
  g.push().translate(0, WALL_TOP + 0.66 + half + 0.99, z + 0.6); pixelText(g, 'III', 0.085, { color: 0x2c2a22 }); g.pop();
  // threshold: a stone step the full width of the gateway and a studded brass sill under the portcullis
  g.box(2 * px + 1.5, 0.12, 1.9, { at: [0, FLOOR + 0.12, z - 0.1], ...STONE_D, bevel: 0.03, col: 'none' });
  g.box(2 * half, 0.05, 0.5, { at: [0, FLOOR + 0.2, 0.25], ...BRASS });
  for (let i = 0; i < 9; i++) g.cyl(0.06, 0.06, 0.03, 6, { at: [-half + 0.3 + i * (2 * half - 0.6) / 8, FLOOR + 0.24, 0.25], ...IRON });
}

/** The west wall's frontispiece: a great blind arch holding the furnace door, raised above the wall between banners and braziers. */
export function court3Backdrop(g: Geo) {
  const half = 3.1, spring = 6.9, z = 0.95;
  // the stage it stands on, and the gable that carries the arch above the wall head
  g.box(15.6, 0.9, 1.5, { at: [0, FLOOR + 0.45, z - 0.2], ...STONE_D, bevel: 0.05, col: true });
  g.box(11.4, 0.16, 1.66, { at: [0, FLOOR + 0.98, z - 0.2], ...STONE, bevel: 0.03, col: 'none' });
  g.box(10.4, 5.6, 0.7, { at: [0, WALL_TOP + 2.6, 0.2], ...STONE_D, col: 'none' });
  g.box(11.0, 0.34, 0.9, { at: [0, WALL_TOP + 5.55, 0.2], ...STONE, bevel: 0.05, col: 'none' });
  for (const [w, y] of [[7.2, 6.0], [3.6, 6.5]] as const) g.box(w, 0.52, 0.8, { at: [0, WALL_TOP + y, 0.2], ...(y > 6.2 ? STONE : STONE_D), bevel: 0.04, col: 'none' });
  for (const s of [-1, 1]) {
    pier(g, s * (half + 0.75), z, 1.3, 1.1, spring - 0.3);
    g.box(1.46, 0.4, 1.26, { at: [s * (half + 0.75), spring - 0.1, z], ...STONE_D, bevel: 0.04, col: 'none' });
    // long shift banners outside the piers, and a brazier at each end of the stage
    g.box(1.5, 0.08, 0.08, { at: [s * 6.05, 9.3, 0.74], ...IRON });
    g.at(s * 6.05, 9.26, 0.74, 0, () => cloth(g, 5.6, 1.3, CRIMSON, 'banner', 0.1, GOLD));
    brazier(g, s * 7.1, FLOOR + 0.9, z - 0.1);
  }
  voussoirs(g, spring + 0.1, half + 0.1, half + 1.45, 13, 1.0, z, 0.45);
  // the furnace door: two riveted iron leaves in a stone reveal, strap hinges, a bar across both
  g.box(2 * half + 0.2, spring - FLOOR - 0.9, 0.3, { at: [0, (spring + FLOOR + 0.9) / 2 + 0.05, 0.62], color: 0x2a2b27, layer: T.METAL, col: 'none' });
  for (const s of [-1, 1]) {
    g.box(half - 0.08, spring - FLOOR - 1.1, 0.14, { at: [s * (half / 2 + 0.02), (spring + FLOOR + 0.9) / 2 + 0.05, 0.8], color: 0x4a4a42, layer: T.PLATE, uvScale: 0.5, col: 'none', bevel: 0.03 });
    for (const y of [2.6, 4.3, 6.0]) {
      g.box(half - 0.5, 0.2, 0.05, { at: [s * (half / 2 + 0.22), y, 0.9], ...IRON });
      for (let k = 0; k < 4; k++) g.cyl(0.05, 0.05, 0.05, 6, { at: [s * (0.5 + k * 0.62), y, 0.94], rot: [Math.PI / 2, 0, 0], color: 0x8b8572, layer: T.METAL, col: 'none' });
    }
  }
  g.box(2 * half - 0.5, 0.26, 0.2, { at: [0, 3.45, 1.0], color: 0x5b4a38, layer: T.TIMBER, col: 'none', bevel: 0.02 });
  for (const s of [-1, 1]) g.box(0.2, 0.5, 0.26, { at: [s * (half - 0.5), 3.45, 0.98], ...IRON });
  // the fanlight: firelight behind a radial iron grille with a brass boss
  g.cyl(half + 0.05, half + 0.05, 0.12, 24, { at: [0, spring + 0.1, 0.6], rot: [Math.PI / 2, 0, 0], color: 0xa9582a, emit: 0.42, col: 'none' });
  for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 8; g.box(half, 0.11, 0.1, { at: [Math.cos(a) * half / 2, spring + 0.1 + Math.sin(a) * half / 2, 0.74], rot: [0, 0, a], ...IRON }); }
  for (const r of [1.15, 2.2]) g.torus(r, 0.05, 4, 20, { at: [0, spring + 0.1, 0.76], ...IRON, arc: Math.PI });
  g.box(2 * half + 0.3, 0.3, 0.34, { at: [0, spring + 0.02, 0.8], ...STONE, bevel: 0.03, col: 'none' });
  g.cyl(0.42, 0.42, 0.14, 12, { at: [0, spring + 0.32, 0.86], rot: [Math.PI / 2, 0, 0], ...BRASS });
}
