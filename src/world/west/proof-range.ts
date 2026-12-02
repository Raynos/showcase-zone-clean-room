// Native fixtures for the west quarry proof yard. The target pivot is local (0,0,0),
// its face looks along +Z, and the downstroke parks it on the bed behind the axle.
import type { Geo } from '../../gfx/geo';
import { T } from '../../gfx/textures';
import { gableRoof, pixelText } from '../props';
import { ASHLAR, BRASS, CHALK, IRON, OAK, OXIDE, SLATE, VERDIGRIS, sheave, stoneArch } from './millwork';

const stone = { color: ASHLAR, layer: T.FREESTONE, uvScale: 0.62 };
const oak = { color: OAK, layer: T.TIMBER, uvScale: 0.75 };
const iron = { color: IRON, layer: T.METAL };
const bronze = { color: BRASS, layer: T.BRASS };

export function firingGallery(g: Geo) {
  const span = 4.5, halfWidth = 2.25, pitch = 0.46, plate = 3.18;
  g.box(5.05, 0.16, 18.8, { at: [0, 0.04, 0], ...stone, col: true });
  for (let bay = 0; bay <= 4; bay++) {
    const z = (2 - bay) * span;
    for (const side of [-1, 1]) {
      const x = side * halfWidth;
      g.box(0.7, 0.48, 0.7, { at: [x, 0.32, z], ...stone, col: true });
      g.box(0.56, 0.18, 0.56, { at: [x, 0.65, z], ...stone });
      g.box(0.34, plate - 0.72, 0.36, { at: [x, (plate + 0.72) / 2, z], ...oak, col: true });
      g.box(0.39, 0.17, 0.41, { at: [x, 0.81, z], ...iron });
      g.box(0.19, 1.12, 0.19, { at: [x - side * 0.39, 2.67, z], rot: [0, 0, -side * 0.72], ...oak });
    }
    g.box(4.85, 0.24, 0.29, { at: [0, plate - 0.12, z], ...oak });
    g.box(0.17, 1.06, 0.18, { at: [0, plate + 0.48, z], ...oak });
    for (const s of [-1, 1]) {
      g.box(Math.hypot(halfWidth, halfWidth * pitch), 0.17, 0.23, { at: [s * halfWidth / 2, plate + halfWidth * pitch / 2 - 0.11, z], rot: [0, 0, -s * Math.atan(pitch)], ...oak });
    }
  }
  // Sloping contact planes follow the slate faces. They meet along the ridge under the roof cog.
  for (const side of [-1, 1]) {
    const run = 2.73;
    g.box(run * Math.hypot(1, pitch), 0.12, 19.4, { at: [side * run / 2, plate + (halfWidth - run / 2) * pitch - 0.08, 0], rot: [0, 0, -side * Math.atan(pitch)], ...oak, col: true });
    g.box(0.31, 0.27, 19.35, { at: [side * halfWidth, plate - 0.10, 0], ...oak });
  }
  g.at(0, plate, 0, 0, () => gableRoof(g, 4.5, 18.8, halfWidth * pitch, { color: SLATE, trim: OAK, tiles: true, ov: 0.48, ovG: 0.30 }));
  for (let lane = 0; lane < 4; lane++) {
    const z = (1.5 - lane) * span;
    // Each bench sits between two posts. The rear aisle stays open for all four bays.
    for (const dz of [-1.4, 1.4]) {
      g.box(0.66, 0.83, 0.33, { at: [-2.08, 0.53, z + dz], ...stone, col: true });
    }
    g.box(0.88, 0.15, 3.75, { at: [-2.08, 1.02, z], ...oak, col: true });
    g.box(0.66, 0.045, 1.55, { at: [-2.08, 1.115, z], color: VERDIGRIS, layer: T.CANVAS });
    g.box(0.14, 0.53, 0.95, { at: [-2.25, 2.77, z], ...iron });
    for (const dz of [-0.34, 0.34]) g.box(0.07, 0.27, 0.06, { at: [-2.25, 3.03, z + dz], ...bronze });
    g.at(-2.17, 2.77, z, Math.PI / 2, () => pixelText(g, String(lane + 1), 0.071, { color: CHALK }));
    // A knee wall on the hillside edge leaves both gable entrances clear.
    g.box(0.32, 0.86, 4, { at: [2.25, 0.51, z], ...stone, col: true });
    g.box(0.43, 0.10, 4.04, { at: [2.25, 0.99, z], ...oak });
  }
  // The stone loading stair meets the south eave. It stands beside the entrance.
  for (let i = 0; i < 7; i++) {
    const h = 0.43 * (i + 1);
    g.box(1.16, h + 0.12, 0.57, { at: [1.94, (h - 0.12) / 2, 13.28 - 0.56 * i], ...stone, col: true });
  }
  g.at(0, 3.11, 9.33, 0, () => {
    g.box(3.75, 0.57, 0.15, { ...oak });
    for (const x of [-1.7, 1.7]) g.box(0.13, 0.63, 0.19, { at: [x, 0, 0], ...bronze });
    g.at(0, 0, 0.09, 0, () => pixelText(g, 'PROOF HALL', 0.069, { color: CHALK }));
  });
}

// In local coordinates the lanes approach the wall from +Z. The south access stair
// meets the coping beside the retained cog position at x = -10.5.
export function proofButts(g: Geo) {
  g.box(21.8, 3.8, 1.24, { at: [0, 1.85, 0], ...stone, col: true });
  g.box(21.9, 0.29, 1.48, { at: [0, 3.89, 0], ...stone, col: true });
  for (let bay = 0; bay < 4; bay++) {
    const x = (bay - 1.5) * 4.5;
    g.box(4.05, 2.92, 0.25, { at: [x, 1.69, 0.65], ...oak });
    // End grain blocks sit recessed inside the stone arch. Each row breaks its joints.
    const colors = [0x887453, 0x9c8561, 0x756447, 0x958268];
    for (let row = 0; row < 5; row++) {
      const half = row % 2, count = 5 + half;
      for (let i = 0; i < count; i++) {
        const start = Math.max(-2, -2 + (i - half / 2) * 0.8);
        const end = Math.min(2, -2 + (i + 1 - half / 2) * 0.8);
        g.box(end - start - 0.025, 0.41, 0.14, { at: [x + (start + end) / 2, 0.49 + row * 0.43, 0.79], color: colors[(i + row * 3 + bay) % 4], layer: T.ENDGRAIN });
      }
    }
    g.at(x, 0, 0.80, 0, () => stoneArch(g, 1.88, 1.28, 2.05, 0.30, 0.42));
    g.box(3.85, 0.24, 0.37, { at: [x, 0.25, 0.78], ...iron });
  }
  for (const x of [-9, -4.5, 0, 4.5, 9]) {
    g.box(0.70, 3.82, 1.62, { at: [x, 1.88, 0.19], ...stone, col: true });
    g.box(0.91, 0.28, 1.86, { at: [x, 3.90, 0.19], ...stone });
  }
  // Freestanding upper trestle and the exposed return sheaves crown the two middle bays.
  for (const x of [-4.5, 0, 4.5]) {
    g.box(0.38, 2.36, 0.48, { at: [x, 5.20, 0], ...oak, col: true });
    for (const side of [-1, 1]) {
      g.box(0.17, 1.50, 0.20, { at: [x + side * 0.45, 5.81, 0], rot: [0, 0, -side * 0.65], ...oak });
    }
  }
  g.box(10.65, 0.33, 0.55, { at: [0, 6.39, 0], ...oak });
  g.box(10.88, 0.12, 0.76, { at: [0, 6.61, 0], color: VERDIGRIS, layer: T.METAL });
  for (const x of [-2.25, 2.25]) {
    g.box(0.25, 0.86, 0.20, { at: [x, 5.92, 0], ...iron });
    g.at(x, 5.61, 0.18, 0, () => sheave(g, 0.68));
    for (const s of [-1, 1]) {
      g.box(0.047, 1.87, 0.047, { at: [x + s * 0.63, 4.70, 0.19], ...iron });
      g.box(0.37, 0.58, 0.32, { at: [x + s * 0.63, 3.77, 0.77], ...iron });
    }
  }
  // Turn the stair into the end of the wall, keeping the 52 m target beds clear.
  for (let i = 0; i < 10; i++) {
    const h = 0.40 * (i + 1);
    g.box(1.28, h + 0.12, 0.52, { at: [-10.35, (h - 0.12) / 2, 5.36 - i * 0.51], ...stone, col: true });
  }
}

export function distancePost(g: Geo, meters: number) {
  g.box(0.48, 0.42, 0.55, { at: [0, 0.17, 0], ...stone, col: true });
  g.box(0.21, 1.29, 0.27, { at: [0, 1.01, 0], ...oak, col: true });
  g.box(0.15, 0.80, 1.28, { at: [0, 1.85, 0], ...oak });
  g.box(0.18, 0.63, 1.12, { at: [0.025, 1.85, 0], ...iron });
  g.box(0.35, 0.12, 1.45, { at: [0, 2.28, 0], ...bronze });
  g.at(0.13, 1.85, 0, Math.PI / 2, () => pixelText(g, meters + 'M', 0.074, { color: CHALK }));
}

export function targetBed(g: Geo) {
  for (const x of [-0.43, 0.43]) {
    g.box(0.18, 0.14, 2.37, { at: [x, 0.02, -0.91], ...oak });
    g.box(0.23, 0.29, 0.46, { at: [x, 0.10, 0], ...iron });
  }
  g.box(1.02, 0.12, 0.33, { at: [0, 0.015, -1.61], ...oak });
  g.cyl(0.105, 0.105, 1.12, 12, { at: [0, 0.12, 0], rot: [0, 0, Math.PI / 2], ...bronze });
}

export function proofTarget(g: Geo, bot: boolean) {
  g.cyl(0.14, 0.14, 0.43, 12, { rot: [0, 0, Math.PI / 2], ...iron });
  for (const side of [-1, 1]) {
    g.box(0.11, 1.45, 0.10, { at: [side * 0.17, 0.73, -0.04], rot: [0, 0, -side * 0.11], ...oak });
  }
  const disk = (r: number, y: number, z: number, thickness: number, color: number, layer: number) =>
    g.cyl(r, r, thickness, 24, { at: [0, y, z], rot: [Math.PI / 2, 0, 0], color, layer });
  if (bot) {
    g.box(0.91, 0.79, 0.16, { at: [0, 1.40, 0], ...oak, bevel: 0.06 });
    g.box(0.54, 0.38, 0.14, { at: [0, 1.98, 0], color: OXIDE, layer: T.METAL, bevel: 0.05 });
    g.box(0.30, 0.07, 0.05, { at: [0, 1.99, 0.08], ...bronze });
    for (const side of [-1, 1]) {
      g.box(0.22, 0.53, 0.13, { at: [side * 0.52, 1.43, 0], rot: [0, 0, side * 0.28], ...iron });
    }
  }
  const y = bot ? 1.45 : 1.5, radius = bot ? 0.34 : 0.62;
  disk(radius, y, 0.025, 0.15, IRON, T.METAL);
  disk(radius * 0.92, y, 0.108, 0.045, CHALK, T.TIMBER);
  disk(radius * 0.69, y, 0.14, 0.032, OXIDE, T.TIMBER);
  disk(radius * 0.43, y, 0.163, 0.022, CHALK, T.TIMBER);
  disk(radius * 0.21, y, 0.181, 0.02, IRON, T.METAL);
}
