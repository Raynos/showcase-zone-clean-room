import * as THREE from 'three';
import { clamp, lerp, smooth, vnoise } from '../core/util';
import type { Game } from '../game';
import { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import { Raw } from './props';
import { RangeMaterial } from './vista/ranges';

type Point = [number, number, number];

// At normal zoom from the west and south walks of the square (-30,6 and
// -19,9), the headwall stands in the notch above the armoury and gate.
// The target is the centre of the break, in world space, for camera work.
export const NORTH_FACE = { x: -190, y: 120, z: -319 };

// Cross sections from scree to summit. Height, wandering fracture, stand-off
// from the survey and half width of the open fault. Keep the same beds through
// all six states. In particular, repairing the wall doesn't heal the rock.
const BEDS = [
  [-12, 10, 24, 0], [38, 8, 20, 0], [62, 11, 11, 0], [74, 5, 10, 2],
  [82, 7, 6, 3], [91, -3, 7, 6], [98, -5, 4, 5], [103, -2, 1, 7],
  [115, -6, 2, 6], [121, 1, -1, 7], [126, 4, -6, 6], [135, 1, -5, 8],
  [143, 8, -7, 7], [149, 6, -13, 10], [159, 10, -16, 12],
] as const;

// Individual ribs carry through several beds. The outer spurs run back
// into the mountain, and the middle of the crown falls away to a saddle.
const RIBS = [
  // fraction across flank, relief, drop at crown, stone
  [0, 0, 7, 0xc6bca5], [.042, 1, 5, 0xbeb299], [.13, -1, 0, 0xa69c88],
  [.21, 1, 2, 0xcabea6], [.28, -3, 7, 0x867f73], [.31, -7, 10, 0x948b7c],
  [.44, 0, 11, 0xc0b79e], [.53, -3, 16, 0xb2a48c], [.62, -11, 26, 0x8a8176],
  [.66, -8, 29, 0x9e998c], [.76, -6, 28, 0xb7ac94], [.85, -13, 42, 0x928979],
  [1, -32, 67, 0x898579],
] as const;

function headwall(stage: number) {
  const g = new Geo(), raw = new Raw(g);
  // Insert one broken step between surveyed bedding planes. Use independent
  // noise on the two flanks so joints die out instead of crossing the fault.
  const sections: number[][] = [];
  BEDS.forEach((bed, i) => {
    if (i) sections.push(bed.map((v, k) =>
      lerp(BEDS[i - 1][k], v, .6) + (k === 1 ? Math.sin(i * 3.7) * 2 : k === 2 ? 1.5 : 0)));
    sections.push([...bed]);
  });
  const row = sections.map(([y, x, z, width], i) => {
    const gap = stage === 0 ? 0 : stage === 1 ? Math.min(2.1, width) * smooth(116, 133, y)
      : stage === 2 ? Math.min(3.5, width) * smooth(85, 103, y) : width;
    const flank = (s: number) => RIBS.map(([u, relief, drop], j): Point => {
      const ridge = u * (s < 0 ? 103 : 93);
      const edge = smooth(0, .32, u);
      const h = y - (drop + edge * (s * 8 + 5 * Math.sin(j * 1.8 + s))) * smooth(32, 159, y);
      const wander = edge * (5 * Math.sin(i * .21 + s) + 2 * Math.sin(j * 4 + s));
      const rough = vnoise(s * j * .81, i * .68, 73) - .5;
      return [
        lerp(x, 0, edge) + s * (ridge + gap * (1 - u)) + wander + u * rough,
        h + edge * (2.5 * Math.sin(j * 2 + i * .2) + rough),
        z + relief + edge * (5 * Math.sin(j * 2.7 + s) + 3 * Math.sin(i * .6 + j))
          + smooth(.01, .22, u) * rough * 4,
      ];
    });
    // The fracture is a recessed channel with two torn lips, including a
    // lowered notch in the skyline. Its throat pinches out at the tip.
    const throat: Point = [x, y - 7 - gap * smooth(135, 159, y), z - gap * 1.35];
    return { left: flank(-1), right: flank(1), gap, throat };
  });

  const last = row.length - 1;
  for (const side of ['left', 'right'] as const) {
    const face = (a: Point, b: Point, c: Point, d: Point, k = 1) => {
      if (side === 'right') raw.flatQuad(a, b, c, d, .038, k);
      else raw.flatQuad(b, a, d, c, .038, k);
    };
    const back = ([x, y]: Point): Point => [x, y * .72, -89];
    for (let i = 1; i <= last; i++) {
      const a = row[i - 1], b = row[i], lo = a[side], hi = b[side];
      if (b.gap > 0) {
        raw.mat(0x161623, T.ROCK);
        if (a.gap > 0) face(a.throat, lo[0], hi[0], b.throat);
        else if (side === 'right') raw.flatTri(lo[0], hi[0], b.throat);
        else raw.flatTri(lo[0], b.throat, hi[0]);
      }
      for (let j = 1; j < hi.length; j++) {
        const fresh = j === 1 && b.gap > 0;
        const shade = .9 + .07 * Math.sin(i * 1.7) + .08 * Math.sin(j * i + (side === 'right' ? 1 : 0));
        raw.mat(fresh ? 0xefd7ae : RIBS[j - 1][3], T.ROCK);
        face(lo[j - 1], lo[j], hi[j], hi[j - 1], fresh ? 1.3 : shade);
      }
      const end = hi.length - 1;
      raw.mat(0x78766b, T.ROCK);
      face(lo[end], back(lo[end]), back(hi[end]), hi[end]);
    }
    // Close the crown, heel and underside. The back is buried in the
    // existing catchment even when viewed from the top of the Rock.
    const ring = (i: number) => row[i].gap ? [row[i].throat, ...row[i][side]] : row[i][side];
    const roof = ring(last), foot = ring(0);
    raw.mat(0x91916d, T.ROCK);
    for (let j = 1; j < roof.length; j++) {
      const p = roof[j - 1], q = roof[j];
      face(p, q, back(q), back(p));
    }
    raw.mat(0x817d71, T.ROCK);
    for (let j = 1; j < foot.length; j++) {
      const p = foot[j - 1], q = foot[j];
      face(back(p), back(q), q, p);
    }
    // Fan the rear wall from inside the mass.
    const outline = [...roof, ...row.slice(1, last).reverse().map(r => r[side].at(-1)!), ...foot.slice().reverse()];
    const hub: Point = [side === 'right' ? 32 : -32, 35, -89];
    for (let j = 0; j < outline.length; j++) {
      const p = back(outline[j]), q = back(outline[(j + 1) % outline.length]);
      if (side === 'right') raw.flatTri(p, q, hub);
      else raw.flatTri(q, p, hub);
    }
  }

  // The first pair of oak shores gets one tie. After relief the timber
  // trestle climbs to the crown, with brass shoes keyed into both cheeks.
  const timber = { layer: T.TIMBER, color: 0xc27b40, uvScale: .15, grad: .62 };
  const iron = { layer: T.METAL, color: 0x433936 };
  const tie = (y: number, x: number, z: number, span: number) => {
    g.box(span * 2 + 6, 4.8, 4, { ...timber, at: [x, y, z] });
    for (const s of [-1, 1]) {
      const u = x + s * span;
      g.box(7, 11, 12, { ...iron, at: [u, y, z - 4] });
      g.box(4, 7, 20, { ...iron, at: [u, y, z - 16] });
      g.box(5.2, 8, 1.4, { layer: T.BRASS, color: 0xe6ae59, at: [u, y, z + 2.6] });
      g.box(3.5, 3.5, 1, { color: 0xffc274, emit: 1.5, at: [u, y, z + 3.6] });
    }
  };
  if (stage >= 4) tie(106, -3, 7, 17);
  if (stage >= 5) {
    tie(124, 3, 2, 19);
    tie(139, 6, -2, 19);
    for (const s of [-1, 1]) {
      g.beam([-3 + s * 17, 106, 7], [3 - s * 19, 124, 2], 3, 3.5, timber);
      g.beam([3 + s * 19, 124, 2], [6 - s * 19, 139, -2], 3, 3.5, timber);
    }
  }
  return g.build();
}

export function buildNorthFace(game: Game, group: THREE.Group) {
  const read = () => clamp(Math.floor(game.state.flag('shift_crack')), 0, 5);
  let stage = read();
  const mesh = new THREE.Mesh(headwall(stage), new RangeMaterial());
  mesh.name = 'North face';
  mesh.position.set(NORTH_FACE.x, 0, NORTH_FACE.z);
  mesh.rotation.y = .46;
  group.add(mesh);
  game.addSystem({
    update() {
      const next = read();
      if (next === stage) return;
      const old = mesh.geometry;
      mesh.geometry = headwall(next);
      old.dispose();
      stage = next;
    },
  });
}
