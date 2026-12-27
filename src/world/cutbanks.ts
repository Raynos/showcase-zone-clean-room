import { Rng } from '../core/util';
import type { Game } from '../game';
import type { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import { cliffHoist } from './cliff-hoist';
import { skin, type Sample } from './cliff-surface';
import { quarry } from './cliff-quarry';
import { Raw } from './props';
import { Ctx } from './dressing/kit';
import type { Terrain } from './terrain';

type P = [number, number, number];
const iron = { color: 0x695441, layer: T.METAL, col: false };
const brass = { color: 0xe1ad5d, layer: T.BRASS, col: false };

// Cast-in survey bolt. The scope reads the bar above the broad arrow.
function datum(g: Geo, t: Terrain, x: number, z: number, yaw: number) {
  const side: P = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const fwd: P = [-side[2], 0, side[0]];
  const rise = (v: P) => Math.atan2(t.h(x - v[0] * .3, z - v[2] * .3) - t.h(x + v[0] * .3, z + v[2] * .3), .6);
  g.at(x, t.h(x, z) + .037, z, yaw, () => {
    g.rotateX(rise(fwd)).rotateZ(-rise(side));
    g.cyl(.37, .42, .27, 8, { ...iron, at: [0, -.045, 0] });
    g.cyl(.321, .335, .03, 12, { layer: T.TILE, color: 0xbe945b, col: false, at: [0, .095, 0] });
    g.cyl(.281, .281, .032, 12, { layer: T.PANEL, color: 0x314750, col: false, at: [0, .105, 0] });
    const chalk = { color: 0xf1d7a1, layer: T.FLAT, col: false };
    g.box(.405, .014, .035, { ...chalk, at: [0, .126, -.09] });
    for (const s of [-1, 0, 1]) g.beam([0, .127, -.065], [s * .145, .127, .137], .032, .016, chalk);
    for (const side of [-1, 1]) for (let i = -1; i <= 1; i++)
      g.box(.046, .014, .018, { ...chalk, at: [.227 * side, .126, i * .061] });
    g.cyl(.044, .05, .032, 6, { ...brass, at: [0, .125, -.18] });
  });
}

export function cutbanks(game: Game) {
  const { terrain: t, chunks } = game, soil = new Ctx(game);
  // A worn approach to the Workings. Leave the sward on both verges.
  for (const [x, z, r] of [[150, 102, 4.5], [146, 100, 3.45], [142, 98, 3], [138, 95.6, 2.4], [134, 92, 2]]) {
    t.stories.thinGrass?.(x, z, r, 0);
    t.stories.stamp(x, z, r * .58, { wear: .67 });
  }

  quarry(soil);
  cliffHoist(game);
  for (const [x, z, yaw] of [[144.6, 162.5, -.2], [176.96, 157.48, .79]]) {
    const g = chunks.solid(x, z), trim = g.trim;
    g.trim = true;
    g.group(() => datum(g, t, x, z, yaw));
    g.trim = trim;
  }
  fractureWall(game);
  soil.flushPaint();
}

// The hot wall fractured as it cooled. Across the ridge a strike has
// fused pale glass into the dark rock below the switchyard's earth straps.
function fractureWall({ terrain: t, chunks }: Game) {
  const r = new Rng(743);
  for (const slag of [true, false]) {
    const g = chunks.solid(slag ? 145 : 90, slag ? 70 : -88), raw = new Raw(g, false);
    const trim = g.trim;
    g.trim = true;
    // The foundry basalt shears in narrow upright ribs. Across the
    // pass, wider slabs of blue granite dip beneath the insulators.
    // Centre, width, toe and upper limit along Z.
    const ribs = slag ? [
      [131, 2.5, 67.1, 72.53], [134.2, 4.1, 66.7, 71.2], [137.45, 2.5, 67.8, 72.3],
      [140.6, 3.7, 66.92, 72.48], [143.33, 2.3, 67.04, 73.48], [146.2, 3.6, 66.55, 71.67],
      [150.48, 4.4, 67.3, 72.17], [154.1, 3.12, 67.4, 72.64], [158, 3.43, 67.5, 71.02],
    ] : [
      [76, 4, -92.35, -87.2], [80, 5.7, -93.12, -86.88], [85.2, 4.8, -92.88, -86.4],
      [90.8, 7.12, -92.5, -86.08], [96.24, 5.33, -93.4, -86.88], [101.35, 6.7, -92.6, -85.7],
    ];
    for (const [x, w, foot, head] of ribs) g.group(() => {
      const stone = slag ? r.pick([0x483238, 0x493439, 0x5a3e39]) : r.pick([0x4a5a65, 0x6d818c, 0x546d79]);
      const rows = [foot - .65, foot + r.range(.24, 1.04), head - r.range(.55, 1.65), head].map((z, i) => {
        const mid = x + (slag ? .05 : .32) * (z - foot) + r.range(-.62, .27);
        const breadth = w * [1.09, .99, 1.1, .83][i];
        const side = (u: number, h: number, k: number): Sample =>
          [mid + breadth * u, z + r.range(-.24, .24), i === 0 || i === 3 ? -.05 : h, k];
        return [side(-.56, -.041, .74), side(r.range(-.39, -.23), .111, .56),
          side(r.range(-.15, .14), .16, i === 1 ? .97 : 1.13), side(.32, .075, .69), side(.54, -.036, .7)];
      });
      raw.mat(stone, T.ROCK);
      for (let i = 1; i < rows.length; i++) for (let j = 0; j < 4; j++) {
        const a = rows[i - 1], b = rows[i];
        skin(raw, t, [a[j], a[j + 1], b[j + 1], b[j]], .18);
      }
    });

    // Foot of the scarp. Dark gravel under the undisturbed ledges,
    // light abraded rims where chunks have just split away.
    const toeColors = slag ? [0x493537, 0x453332, 0x613e3c] : [0x4f6673, 0x344a5e, 0x617381];
    const toes = slag ? [[132, 66.7, 6], [138.6, 67.2, 4.2], [145, 66.95, 5.8], [153.1, 67.46, 6.6], [157.7, 67.1, 3]]
      : [[76.7, -92.49, 4.5], [80, -92.48, 2.67], [83.3, -92.7, 3.57], [88, -92.14, 5.4],
        [93.15, -92.73, 3.86], [96, -92.67, 2.16], [102, -92.2, 6.1]];
    for (const [x, z, w] of toes) g.group(() => {
      const peak = slag ? r.range(.96, 1.7) : r.range(1.46, 3.66);
      const rows = [-.52, -.25, .06, .35, .55].map((u, i) => {
        const end = i === 0 || i === 4;
        const front = z + r.range(-.57, .17) - (slag ? .89 : 0);
        const rise = peak * [.13, .27, 1, .54, .29][i];
        const p = (v: number, h: number, k: number): Sample =>
          [x + u * w + v * (slag ? -.2 : .41), front + v, end ? -.04 : h, k];
        return [p(-r.range(.65, 1.08), -.03, .78), p(0, .063, .64),
          p(rise * .54, .187, i === 2 ? 1.25 : .89), p(rise, -.048, .91)];
      });
      for (let i = 1; i < rows.length; i++) for (let j = 0; j < 3; j++) {
        const a = rows[i - 1], b = rows[i];
        raw.mat(toeColors[j], j === 0 ? T.GRAVEL : T.ROCK);
        skin(raw, t, [a[j], a[j + 1], b[j + 1], b[j]], .31);
      }
    });

    // One continuous cross section from the dark rind to the hot
    // core. Each fork starts inside the parent. All free ends dive
    // back through the wall, including where the terrain folds.
    const vein = (path: [number, number][], width: number, fork = false) => g.group(() => {
      if (fork) {
        // Extend the buried start through the joint so the first exposed
        // cross section sits directly on the main fracture.
        const [x, z] = path[0], [u, v] = path[1];
        path = [[x + .035 * (x - u), z + .035 * (z - v)], ...path];
      }
      const rows = path.map(([x, z], i) => {
        const w = (width * (1 - i / path.length) + .008) * r.range(.81, 1.17);
        const end = i === path.length - 1 || i === 0;
        const p = (u: number, h: number): Sample => [x + w * u, z, end ? -.045 : h, 1];
        return [p(-3.81, -.076), p(-1.8, .2), p(-1, .231), p(-.32, .245),
          p(.32, .245), p(1, .231), p(1.8, .2), p(3.86, -.076)];
      });
      for (let i = 1; i < rows.length; i++) for (let j = 0; j < 7; j++) {
        const a = rows[i - 1], b = rows[i], band = Math.abs(3 - j);
        if (band === 3) raw.mat(slag ? 0x2d1e21 : 0x273c49, T.ROCK);
        else if (band === 2) raw.mat(slag ? 0x993916 : 0x43747f, T.ROCK, .12);
        else if (band || i > rows.length * .64) raw.mat(slag ? 0xe44b13 : 0x72afc2, T.FLAT, .31);
        else raw.mat(slag ? 0xffab51 : 0xc6e6eb, T.FLAT, .36);
        skin(raw, t, [a[j], a[j + 1], b[j + 1], b[j]], .33);
      }
    });
    if (slag) {
      vein([[142.6, 73.6], [143, 73], [143.5, 72], [143, 71.5], [143.3, 70.7], [142.6, 70], [142.8, 69], [141.9, 68], [142, 67.4]], .19);
      vein([[143.3, 70.7], [144.1, 70], [144.7, 69.7], [144.5, 69.35], [144.85, 69.1]], .087, true);
      vein([[151.15, 72.7], [150.83, 71.85], [150.47, 71.32], [150.8, 70.7], [150.56, 70.12], [150.87, 69.4], [150.57, 68.61], [149.84, 68], [149.83, 67.32]], .125);
      for (const x of [140, 144, 150, 154]) t.stories.stamp(x, 67.2, 3.7, { scorch: .92 });
    } else {
      vein([[94.6, -85.5], [94, -86], [93, -87], [94, -87.75], [91.8, -88.5], [92.75, -89], [91.7, -90], [92.5, -91], [93.8, -92]], .13);
      vein([[91.8, -88.5], [90, -88.94], [89.2, -89.63], [87.25, -90], [86.5, -90.58], [85.2, -90.8]], .08, true);
      vein([[94, -87.75], [97, -88.2], [97.4, -88.8], [99, -89.34], [100, -89.47]], .075, true);
      // Porcelain standoffs carry a weathered copper bus along the face.
      g.group(() => {
        let last: P | undefined;
        for (const x of [79, 83, 87, 91, 95, 99, 103]) {
          const y = t.h(x, -88) + .09;
          const tip: P = [x, y, -88.84];
          g.beam([x, y, -87.32], tip, .22, .24, iron);
          for (let k = 0; k < 4; k++) g.cyl(.46, .32, .148, 6, {
            at: [x, y, -88.73 + k * .184],
            rot: [Math.PI / 2, 0, 0], color: k === 0 ? 0xb98a47 : 0xa4c8ba, layer: k === 0 ? T.BRASS : T.TILE, open: k > 0, col: false
          });
          if (last) {
            g.beam(last, tip, .17, .18, { ...iron, color: 0x458681 });
            const low: P = [x - 2, (last[1] + y) * .5 - .62, -88.96];
            g.beam(last, low, .075, .075, brass);
            g.beam(low, tip, .075, .075, brass);
          }
          last = tip;
        }
      });
    }
    g.trim = trim;
  }
}
