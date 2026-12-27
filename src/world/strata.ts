import { Rng, lerp } from '../core/util';
import type { Game } from '../game';
import type { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import { BAND_GATES, BANDS, HALF, LOCKS_OUTFALL, WORKINGS_MOUTH, roadDist } from './layout';
import { Raw } from './props';
import type { Terrain } from './terrain';
import { cutbanks } from './cutbanks';

type Point = [number, number, number];
type Face = { x: number; z: number; nx: number; nz: number; band: number };
type Site = Face & { y: number };

// Metres between joints, thickness, depth of the nose, colour of the cut
// stone and of its ironwork. Low shale looks different from basalt even
// in silhouette. The large-scale weathering is in the height grid (ledges).
const ROCK = [
  { width: 5.6, height: 4.1, nose: 2.4, stone: 0xa49880, iron: 0xc58643 }, // Fields
  { width: 7.3, height: 2.5, nose: 2.7, stone: 0x727a7b, iron: 0x518889 }, // Docks
  { width: 8.4, height: 4.2, nose: 3.2, stone: 0xad6d4b, iron: 0xe5b567 }, // Heights
  { width: 2.9, height: 8.3, nose: 2.9, stone: 0x514949, iron: 0xbd532d }, // Slag
  { width: 4.3, height: 6.6, nose: 2.6, stone: 0x755a4d, iron: 0xa25f37 }, // Row
  { width: 3.8, height: 7.8, nose: 2.3, stone: 0x656f7a, iron: 0x4a9799 }, // Arc
];
const steel = { color: 0x403e39, layer: T.METAL, col: 'none', uvScale: .38 } as const;
const wood = { ...steel, color: 0x7b5237, layer: T.TIMBER, grad: .72 };

function sample(t: Terrain, p: Face, u: number, v: number) {
  return t.h(p.x + p.nz * u + p.nx * v, p.z - p.nx * u + p.nz * v);
}

/** All projections, including the foot of a knee brace, must be over
 * inaccessible terrain. Keep a margin around it for the hero and horse. */
function high(t: Terrain, p: Face, half: number, front: number) {
  const a = Math.ceil((half + 1) / 2) * 2, b = Math.ceil((front + 1) / 2) * 2;
  for (let u = -a; u <= a; u += 2) for (let v = -6; v <= b; v += 2) {
    if (t.reachable(p.x + p.nz * u + p.nx * v, p.z - p.nx * u + p.nz * v)) return false;
  }
  return true;
}

// Look from the crest down the fall line for a steep, supported panel.
// A wall shared by two bands is sampled independently from either side.
function find(t: Terrain, face: Face, half: number, front: number, inset = false) {
  const rim = Math.max(Math.abs(face.x), Math.abs(face.z)) === HALF;
  let best: Site | undefined, score = -Infinity;
  for (let d = rim ? 6 : 2; d <= (rim ? 22 : 10); d += 2) {
    const x = face.x + face.nx * d, z = face.z + face.nz * d;
    const p = { ...face, x, z, y: t.h(x, z) };
    const rise = p.y - sample(t, p, 0, 2);
    if (p.y < 7 || rise < 2.3 || roadDist(x, z) < 5) continue;
    if (!inset) {
      if (!high(t, p, half, front)) continue;
      // Low corners of a bed and the heels of the timbers are inside the
      // face even where the hill turns away at one end of the run.
      if ([-half, 0, half].some(u => sample(t, p, u, -4) < p.y - 1)) continue;
    }
    const rank = Math.min(8, rise) - .23 * Math.abs(p.y - (rim ? 19 : 13));
    if (rank > score) { score = rank; best = p; }
  }
  return best;
}

/** Closed jointed blocks. The toe pulls back into the bank, the brow
 * catches a narrow line of light, and the top is one dipping plane. */
function bed(g: Geo, r: Rng, t: Terrain, p: Site, width: number, height: number, nose: number) {
  const band = p.band;
  const stone = ROCK[band - 1];
  const raw = new Raw(g).mat(stone.stone, T.ROCK);
  const w = width / 2, h = height;
  const taper = band === 6 ? .53 : band === 4 ? .94 : r.range(.76, .97);
  const tilt = band === 5 ? .29 : r.range(-.12, .13);
  const dip = band === 2 || band === 3 ? .036 : r.range(-.19, .16);
  const outline = [
    [-w, -4], [-w, nose * .31], [-w * r.range(.46, .88), nose * .9],
    [w * r.range(.06, .51), nose], [w * .88, nose * r.range(.5, .9)], [w, -.4], [w, -4],
  ];
  const ring = (y: number, span: number, setback: number) => outline.map(([x, z]): Point => [
    x * span + tilt * (y + .12) * w,
    y * h + x * dip + z * .054,
    z - Math.max(0, z) * setback,
  ]);
  const base = ring(-.58, 1, -.22), lip = ring(.28, 1, 0), crown = ring(.44, taper, .15);
  // Continue the spurs all the way down to scree. A uniform horizontal
  // cut under them makes a row of floating teeth on an undulating face.
  for (const v of base) v[1] = Math.min(v[1], sample(t, p, v[0], v[2]) - p.y - 1.1);
  const shade = r.range(.83, 1.17);
  for (let i = 0; i < base.length; i++) {
    const j = (i + 1) % base.length;
    raw.flatQuad(base[i], base[j], lip[j], lip[i], .14, shade * r.range(.64, .92));
    raw.flatQuad(lip[i], lip[j], crown[j], crown[i], .14, shade * 1.18);
    if (i && j) {
      raw.flatTri(crown[0], crown[i], crown[j], .14, shade);
      raw.flatTri(base[0], base[j], base[i], .14, shade * .52);
    }
  }
  STRATA.blocks++;
}

/** The load takes a path from the cap into stacked boxes or an oak
 * diagonal, down to the sill, then through two knees into the mountain. */
function shores(g: Geo, r: Rng, band: number, tiers = r.pick([1, 2, 2, 3])) {
  const paint = ROCK[band - 1].iron;
  const levels = tiers, h = levels * 1.48, side = r.sign();
  const crates = band === 1 || r.chance(.73);
  // Keep each load and its supports as one LOD. Small fittings can go
  // earlier without leaving a crate or a beam in mid-air.
  g.group(() => {
    for (const s of [-1, 1]) {
      const x = s * 2.05;
      g.box(.58, .61, 7, { ...wood, at: [x, -.53, -.12] });
      g.beam([x, -3.6, -2], [x, -.63, 2.92], .52, .5, wood);
      g.box(.49, h + .6, .56, { ...wood, at: [s * 2.35, h * .5, 2.53] });
    }
    g.box(5.6, .5, 3.3, { ...wood, at: [0, -.25, 1.67] });
    g.box(5.9, .62, 7, { ...wood, at: [0, h + .3, -.46] });
    if (crates) {
      for (let i = 0; i < levels; i++) {
        const x = -side * 1.02, y = i * 1.48 + .74;
        g.box(1.94, 1.48, 1.85, { ...wood, layer: T.PLANKS, color: r.pick([0xb9844d, 0xaf7842, 0x94714f]), at: [x, y, 1.96] });
      }
    } else {
      g.beam([-side * 2, 0, 2.35], [0, h, 2.35], .52, .48, wood);
    }
    g.beam([side * 2, 0, 2.35], [0, h, 2.35], .52, .48, wood);
    g.box(1.1, .68, 7.1, { ...steel, color: paint, at: [0, h + .3, -.46] });
  });
  const saved = g.lodK;
  g.lodK = .52;
  for (const s of [-1, 1]) {
    g.box(.64, .67, .6, { ...steel, at: [s * 2.05, -.53, 3.14] });
    g.box(.61, .58, .65, { ...steel, color: paint, at: [s * 2.35, h - .25, 2.53] });
  }
  if (crates) for (let i = 0; i < levels; i++) {
    const x = -side * 1.02, y = i * 1.48;
    for (const s of [-1, 1]) {
      g.box(.16, 1.48, 1.96, { ...steel, at: [x + s * .74, y + .74, 1.96] });
      g.beam([x - .7 * s, y + .07, 2.92], [x + .7 * s, y + 1.4, 2.92], .15, .11, { ...wood, color: paint });
    }
  }
  g.lodK = saved;
}

// The short ridge between the two low passes is too narrow for a full
// apron. Support the winding gear here with a pair of recessed galleries.
// Their knees start inside the rock, above the last reachable slope.
function windingGallery(game: Game, r: Rng) {
  const t = game.terrain, g = game.chunks.solid(118, -32);
  for (const z of [-35, -29]) {
    g.at(117, 15.7, z, -Math.PI / 2, () => shores(g, r, 1, 3));
    STRATA.shores++;
  }
  for (const z of [-41, -38.5, -25.5, -23]) {
    const p = { x: 117, y: t.h(117, z), z, nx: -1, nz: 0, band: 1 };
    g.at(p.x, p.y, p.z, -Math.PI / 2, () =>
      g.group(() => bed(g, r, t, p, 3.7, r.range(5.2, 8), 1.45)));
  }
}

// Some low ridges can be reached from the back. These get recessed
// survey ties alone. Each band of iron follows an actual 2 m grid edge,
// so it never bridges a hollow or presents a new step to climb.
function tie(g: Geo, t: Terrain, p: Site, r: Rng) {
  const paint = ROCK[p.band - 1].iron, saved = g.lodK;
  const count = r.int(1, 3);
  g.lodK = .18;
  g.group(() => {
    for (let u = count === 3 ? -2 : 0; u <= (count === 1 ? 0 : 2); u += 2) {
      const y = sample(t, p, u, 0) - p.y, down = sample(t, p, u, 2) - p.y;
      if (y - down < 1.75) continue;
      // The hot cut has a deep iron shoe on either end of the tie.
      // Its through pin points along the local normal, even where
      // the next panel of basalt pitches much more steeply.
      const foundry = p.band === 4 && p.nz === -1 && p.x >= 130 && p.x <= 160;
      g.beam([u, y, 0], [u, down, 2], .43, foundry ? .22 : .17, wood);
      for (const v of [.14, .83]) {
        g.beam([u, lerp(y, down, v - .07), 2 * v - .14], [u, lerp(y, down, v + .07), 2 * v + .14], .68, .24, { ...steel, color: foundry ? 0x794638 : paint });
        if (foundry) g.at(u, lerp(y, down, v), 2 * v, 0, () => {
          g.rotateX(Math.atan2(y - down, 2));
          g.box(.56, .13, .31, { ...steel, at: [0, .15, 0] });
          g.cyl(.105, .136, .1, 6, { ...steel, color: 0xb1774b, at: [0, .235, 0] });
        });
      }
      if (u !== 2 && count > 1) g.beam([u, y, 0], [u + 2, sample(t, p, u + 2, 0) - p.y, 0], .21, .25, steel);
    }
  });
  g.lodK = saved;
}

export const STRATA = { blocks: 0, shores: 0, ties: 0 };

export function build(game: Game) {
  const t = game.terrain, r = new Rng(9091);
  STRATA.blocks = STRATA.shores = STRATA.ties = 0;
  windingGallery(game, new Rng(713));
  cutbanks(game);
  const station = (face: Face) => {
    const { x, z, band } = face;
    if (band === 1 && x === 120 && z > -43 && z < -20) return;
    if (BAND_GATES.some(p => Math.hypot(p.x - x, p.z - z) < p.half + 4)
      || Math.hypot(x - WORKINGS_MOUTH.x, z - WORKINGS_MOUTH.z) < 18
      || Math.hypot(x - LOCKS_OUTFALL.x, z - LOCKS_OUTFALL.z) < 19) return;
    const seat = find(t, face, 3, 3.5);
    const p = seat ?? find(t, face, 0, 0, true);
    if (!p) return;
    const yaw = Math.atan2(face.nx, face.nz);
    const g = game.chunks.solid(p.x, p.z);
    g.at(p.x, p.y, p.z, yaw, () => {
      if (seat) { shores(g, r, band); STRATA.shores++; }
      else { tie(g, t, p, r); STRATA.ties++; }
    });
    const rock = ROCK[band - 1];
    // Run each spur through several joints with one tall member, some
    // partial ones and the odd missing bay. The narrow cooling columns
    // bunch more closely than the broad shelves under the survey camp.
    for (const sign of [-1, 1]) {
      const extent = r.range(7, 12);
      for (let u = 4; u < extent;) {
        const w = rock.width * r.range(.72, 1.32), h = rock.height * r.range(.76, 1.55);
        const nose = rock.nose * r.range(.65, 1.26);
        const offset = sign * 2 * Math.round((u + w * .32) / 2);
        u += w * .81;
        const center = { ...face, x: x + face.nz * offset, z: z - face.nx * offset };
        const at = find(t, center, w * .6, nose * 1.22);
        if (!at || Math.max(Math.abs(at.x), Math.abs(at.z)) + w * .6 > HALF) continue;
        g.at(at.x, at.y, at.z, yaw, () => {
          g.group(() => bed(g, r, t, at, w, h, nose));
          if ((band === 2 || band === 3) && r.chance(.72)) {
            const top = { ...at, x: at.x - at.nx, z: at.z - at.nz, y: at.y + h * .68 };
            g.at(0, h * .68, -1, 0, () => g.group(() => bed(g, r, t, top, w * .84, h * .62, nose * .8)));
          }
        });
      }
    }
  };
  // Stations stay on even coordinates. Every face has its own inwards
  // normal, including the two sides of a dividing ridge.
  for (const { id: band, x0, x1, z0, z1 } of BANDS) {
    for (let x = x0 + 10; x < x1; x += 20) {
      station({ x: x + r.int(-1, 1) * 2, z: z0, nx: 0, nz: 1, band });
      station({ x: x + r.int(-1, 1) * 2, z: z1, nx: 0, nz: -1, band });
    }
    for (let z = z0 + 10; z < z1; z += 20) {
      if (x0 > 10) station({ x: x0, z: z + r.int(-1, 1) * 2, nx: 1, nz: 0, band });
      station({ x: x1, z: z + r.int(-1, 1) * 2, nx: -1, nz: 0, band });
    }
  }
}
