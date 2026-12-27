import { Rng } from '../core/util';
import { T } from '../gfx/textures';
import type { Ctx } from './dressing/kit';
import { roadDist } from './layout';
import { Raw } from './props';
import { skin, type Sample } from './cliff-surface';

// The quarry runs through the same three beds from the entry to the
// camp. A pale fracture in hard sandstone, a recess eaten out of the
// softer iron-rich stone and a low tongue of washed gravel below it.
type Section = [x: number, z: number, breadth: number, value?: number];
const sand = 0x9b806a, ironstone = 0x896954, shale = 0x786b61;

export function quarry(soil: Ctx) {
  const { terrain: t, chunks } = soil.game;
  // The whole contact patch drops as one detail. The ground already
  // casts its shadow. Splits in the lip stay attached at every distance.
  function patch(x: number, z: number, build: (raw: Raw) => void) {
    const g = chunks.solid(x, z), saved = g.trim;
    g.trim = true;
    g.group(() => build(new Raw(g, false)));
    g.trim = saved;
  }

  function wash(x: number, z: number, r: number, color: number, k: number) {
    const radius = Math.min(r, roadDist(x, z) - .22);
    if (radius > .25) soil.paint(x, z, radius, { color, k, gravel: .78 });
  }

  // Sections run along the break of slope. The back and both ends die
  // into the bank, with just the broken leading edge proud of the cut.
  function bed(nx: number, nz: number, stone: number, path: Section[]) {
    const [x, z] = path[0], r = new Rng(Math.round(x * 317 + z * 217));
    patch(x, z, raw => {
      const sections: Section[] = [];
      // Narrow splits run across the lip, feathering to a dark stain.
      for (let i = 0; i < path.length; i++) {
        const [x, z, w, k = 1] = path[i];
        if (i) {
          const [a, b, v, h = 1] = path[i - 1];
          const length = Math.hypot(x - a, z - b);
          if (length > 1.6) {
            const f = r.range(.28, .73);
            const split = i > 1 && i < path.length - 1 && r.chance(.39);
            for (const u of split ? [f - .066, f, f + .071] : [f]) {
              const notch = split && u === f;
              const dx = r.range(-.09, .095) - (notch ? .156 : 0);
              sections.push([a + u * (x - a) + nx * dx, b + u * (z - b) + nz * dx,
                (v + (w - v) * u) * r.range(.79, 1.15), (h + (k - h) * u) * (notch ? .42 : r.range(.83, 1.05))]);
            }
          }
        }
        sections.push(path[i]);
      }
      const rows = sections.map(([x, z, w, shade = 1], i) => {
        const end = i === 0 || i === sections.length - 1;
        const relief = Math.min(1, w * 1.25, shade) * r.range(.7, 1);
        const point = (v: number, h: number, k: number): Sample =>
          [x + nx * w * v, z + nz * w * v, end ? -.026 : h * relief, k * shade];
        wash(x, z, Math.max(1.35, w * 1.12), 0x896751, .16);
        return [
          point(-r.range(.75, 1.21), -.03, .93),
          point(-r.range(.21, .61), .037, r.range(.72, 1.04)),
          point(-r.range(.006, .061), .083, r.range(.94, 1.11)),
          point(0, .107, 1.06),
          point(r.range(.023, .073), .029, .72),
          point(r.range(.101, .27), r.range(.009, .032), r.range(.88, 1.18)),
          point(r.range(.36, .68), -.029, 1.22)
        ];
      });
      const colors = [stone, stone, stone === shale ? 0x907b69 : 0xa5886f, 0x866e5a, stone, 0x9d8065];
      for (let i = 1; i < rows.length; i++) {
        const a = rows[i - 1], b = rows[i];
        for (let j = 0; j < colors.length; j++) {
          raw.mat(colors[j], T.ROCK);
          skin(raw, t, [a[j], b[j], b[j + 1], a[j + 1]], j === 5 ? .54 : .35);
        }
      }
    });
  }

  // Runoff cuts dark rills across the strike. The silt caught either
  // side of the throat is pale and coarsens towards the fan.
  function rill(path: Section[]) {
    const [x, z] = path[0], r = new Rng(Math.abs(z * 91));
    patch(x, z, raw => {
      const [X, Z] = path[path.length - 1];
      const length = Math.hypot(X - x, Z - z), nx = (z - Z) / length, nz = (X - x) / length;
      const rows = path.map(([x, z, w], i) => {
        const end = i === 0 || i === path.length - 1;
        const p = (u: number, h: number, k: number): Sample => [x + u * w * nx, z + u * w * nz, end ? -.022 : h, k];
        wash(x, z, w + 1.06, 0x72594d, .41);
        return [p(-1, -.012, 1), p(-r.range(.21, .56), .021, 1.03),
          p(-r.range(.063, .17), .019, .72), p(r.range(.04, .24), .024, .89),
          p(r.range(.27, .73), .024, 1), p(1, -.014, .94)];
      });
      const colors = [0x886b54, 0x867468, 0x6e5c53, 0x977c64, 0x866c57];
      for (let i = 1; i < rows.length; i++) for (let j = 0; j < colors.length; j++) {
        const a = rows[i - 1], b = rows[i], gravel = i > path.length * .7;
        raw.mat(colors[j], gravel ? T.GRAVEL : T.ROCK);
        skin(raw, t, [a[j], a[j + 1], b[j + 1], b[j]], gravel ? .88 : .53);
      }
    });
  }
  rill([[146.6, 159, .23], [147, 161, .73], [146.96, 162, .42], [147.45, 163.5, .65],
    [147.23, 164, .79], [147.61, 165.45, 1.06], [148.38, 166.27, 1.83], [148.61, 167, .8]]);
  rill([[174.38, 153.29, .53], [175.52, 154.57, 1.5], [176.53, 155.06, 2.17], [177.42, 156.55, 1.87],
    [178.26, 156.9, 2.35], [178.43, 157.32, 2.65], [179.18, 157.64, 3.05],
    [179.94, 157.85, 2.35], [180.55, 158.43, 1.64], [181.31, 158.67, .83], [181.65, 158.8, .2]]);
  rill([[178, 109, .32], [180, 109.53, .8], [180.66, 109.4, .75], [182, 109.8, 1.16],
    [182.7, 110.33, .85], [184, 110.24, 1.27], [185.16, 111, 1.47], [185.95, 111.46, .27]]);
  rill([[228, 154.6, .25], [226.5, 153, 1.15], [225.6, 152.2, 1.28], [224.1, 151.85, 1.69],
    [223.55, 151, 1.29], [222.44, 150.6, 1.45], [221.3, 149.6, 2.22], [220.26, 149, .65]]);

  // Slivers torn off the toe remain half buried in the wash.
  function spall(nx: number, nz: number, x: number, z: number, w: number, d: number) {
    const r = new Rng(Math.round(x * 71 + z * 217));
    patch(x, z, raw => {
      for (let i = 0; i < 5; i++) {
        const u = i === 0 ? 0 : r.range(-.94, .94) * w, v = i === 0 ? 0 : r.range(.42, 1.27) * d;
        const size = i === 0 ? 1 : r.range(.18, .56);
        const point = (a: number, b: number, h: number, k: number): Sample => {
          const along = u + w * size * a, down = v + d * size * b;
          return [x + along * nz + down * nx, z - along * nx + down * nz, h * size, k];
        };
        const tip = point(r.range(-.21, .21), .17, .099, 1.18);
        const base = [point(-.62, -.36, -.028, .71), point(.37, -.53, -.03, .97),
          point(.52, .18, -.024, .78), point(.21, .41, -.034, .53), point(-.46, .27, -.046, .64)];
        for (let j = 0; j < 5; j++) {
          raw.mat(j < 2 ? r.pick([0xb89571, 0x987453, 0xa38066]) : 0x795842, T.ROCK);
          skin(raw, t, [base[j], base[(j + 1) % 5], tip], .57);
        }
      }
    });
  }
  spall(0, 1, 146.2, 164.34, 1.27, .6);
  spall(0, 1, 148.52, 165.14, .99, .56);
  spall(.77, .63, 178.36, 158.47, 1.2, .58);
  spall(.77, .63, 179.26, 158.31, .66, .31);
  spall(.77, .63, 178.89, 156.42, .8, .46);
  spall(1, 0, 183.44, 109.5, .86, .57);
  spall(1, 0, 184.3, 112.8, 1.08, .63);
  spall(-.77, -.63, 223.13, 151.34, 1.67, .84);

  // Pass from the docks. The sandstone lip climbs towards the survey
  // nail then the joint opens out into two separate benches.
  bed(0, 1, sand, [[134, 160, .3], [137, 161.3, 1.8], [138.5, 162.2, 2.4], [140, 162, 2.9],
    [142, 162.8, 3], [144.5, 163.15, 2.7], [145.3, 163, 2, .76], [146.3, 162.46, 1, .55], [147, 161.83, .4]]);
  bed(0, 1, ironstone, [[137.4, 163.6, .3], [140, 164.1, .94], [142.7, 164.2, 1.15],
    [144.2, 164.67, 1.22], [145.9, 164.4, .47], [146.8, 164, .4]]);
  bed(0, 1, ironstone, [[147, 162.8, .26], [148.6, 163, 2, .8], [151, 164.2, 2.6], [153.7, 164.95, 2.4],
    [155, 164.87, 2.7], [156.2, 165.4, 2.2], [160, 165.83, 1.6], [163, 165, .4]]);

  // The high bend. The two long shoulders turn with the hill. Water
  // escapes between them, spreading into an apron just above the trail.
  bed(.77, .63, ironstone, [[165, 164, .45], [169, 162.7, 1.8], [172, 162, 2.6], [174.3, 160.7, 2.8],
    [176, 159.38, 3.27], [176.8, 158.48, 2.7], [177.95, 157.99, 2.6, .83], [177.51, 157.35, 2.1, .82], [176.96, 156.71, .66]]);
  bed(.77, .63, sand, [[172, 163, .3], [174.4, 162.3, .9], [175.2, 162.1, 1.5], [177, 160.8, 1.32],
    [178.8, 159.6, 1.25, .8], [179.1, 158.9, .57], [179, 158.38, .35]]);
  bed(.83, .56, sand, [[177.85, 156.48, .32], [178, 156.02, 1.65, .59], [178.65, 155.78, 2.5, .78],
    [179.18, 154.98, 3.1], [179.8, 154.4, 3.5], [180.5, 152, 2.63], [181.66, 150.3, 3.22],
    [181.8, 149, 2.4], [182.6, 147.95, 1.84], [182.85, 145.94, .46]]);
  bed(1, 0, shale, [[179.28, 157.03, .56], [179.75, 156.35, 1.23, .72], [180.4, 155.8, 1.97, .8], [181, 154.7, 1.78],
    [182.5, 152, 1.88], [183.1, 150.38, 1.88], [183, 148.6, 1.75], [183.5, 146, 1.62], [182, 143, .44]]);
  bed(1, 0, ironstone, [[181.4, 146, .45], [181.87, 143, 2.3], [181.13, 140, 1.6], [180, 138, .4]]);

  // Beneath the camp a thin band of grey shale comes to the surface.
  bed(1, 0, ironstone, [[179.1, 100, .34], [180.5, 103, 1.05], [180.5, 105.4, 2.55], [181.37, 106.4, 2.2],
    [181.8, 108.46, 2, .7], [181.52, 109.5, .53, .53], [180.72, 110.4, .18]]);
  bed(1, 0, sand, [[179.54, 109.8, .2], [181.28, 110.4, 1.75, .61], [182, 111.6, 2.46, .89],
    [181.97, 113.38, 3], [182.53, 114.2, 3.55], [182, 116.7, 2.68], [181, 118, 1.66], [181.2, 120, .34]]);
  bed(1, 0, shale, [[181.48, 104.18, .43], [182, 105.7, .9], [182.96, 106.6, 1.75], [183, 108.75, 1.03],
    [183.7, 111.3, .87, .68], [183.84, 113, 1.63], [184.1, 114.6, 1.24], [183.5, 117.2, .28]]);
  bed(1, 0, ironstone, [[181, 118, .4], [182.35, 120, 1.36], [182.12, 123, 2.6], [183.3, 125.2, 2.38], [182.5, 127.3, .8], [181, 128, .4]]);

  // The east buttress exposes the roots of the same formation.
  bed(-1, 0, shale, [[229, 137, .4], [227, 142, 2.8], [226.6, 146, 3.42], [225.4, 149.8, 3.4],
    [225.03, 150.93, 2.12, .94], [224.55, 151.7, .77]]);
  bed(-.84, -.54, ironstone, [[225.68, 149.7, .44], [225, 151.17, 2.5], [224, 152.5, 2.8],
    [222.43, 153.34, 3.9], [221.62, 154.4, 3.2], [222, 156, 2.8], [222.6, 157.83, 1.86, .84], [222.15, 160, .62]]);
  bed(0, -1, sand, [[213, 157, .4], [216.3, 156.6, 1.8], [217.46, 155.97, 2.48], [220.3, 155.54, 2.12], [222, 156, .5]]);

  // The lower sill fans out into gravel on the inside turn.
  for (const [x, z, r] of [[182, 155, 1.87], [183, 153, 2.14], [184.6, 151.7, 1.66],
    [184.41, 149, 1.87], [184, 147, 2.35], [183.05, 144.84, 1.72], [181.31, 156.42, 1.64]])
    wash(x, z, r, 0x816858, .54);
  spall(1, 0, 183.54, 151.75, 1.37, .7);
  spall(1, 0, 182.21, 154.37, 2.08, .88);
  spall(0, -1, 222.12, 153.52, 1.87, .77);

  // Small clumps stay in the seep, out of the dry middle of the fan.
  // Folded leaves share one buried root per rosette.
  for (const [x, z, radius] of [[178.53, 156.69, .36], [178.18, 158.42, .22], [182.53, 153.63, .4],
    [184.18, 111.26, .31], [222.63, 152.24, .34]]) {
    const r = new Rng((x * 342 + z * 91) * 10);
    patch(x, z, raw => {
      for (let i = 0; i < 2; i++) {
        const a = x + r.range(-.26, .26), b = z + r.range(-.25, .25);
        const y = t.h(a, b);
        for (let j = 0; j < 7; j++) {
          const angle = j * 2.4 + r.range(-.28, .28), dx = Math.cos(angle), dz = Math.sin(angle);
          const w = r.range(.03, .061), h = radius * r.range(.67, .97);
          const point = (u: number, v: number, lift: number): [number, number, number] => {
            const X = a + u * dx - v * dz, Z = b + u * dz + v * dx;
            return [X, y + lift, Z];
          };
          const root = point(0, 0, -.07), tip = point(h * .88, 0, h * .88);
          const l = point(h * .39, -w, h * .79), m = point(h * .39, w, h * .79);
          raw.mat(r.pick([0x757b51, 0x7b8351, 0xa79967, 0x556744]), T.FLAT);
          raw.flatTri(l, m, tip, 1); raw.flatTri(m, l, tip, 1, .68);
          raw.flatTri(m, l, root, 1, .83); raw.flatTri(l, m, root, 1, .63);
        }
      }
    });
  }

  // Water bleeding down from the first bench fades into the scree.
  rill([[126, 97.37, .4], [127.1, 97.67, .5], [128, 97.42, 1.1], [130, 97.8, 1.27], [132, 97.44, .3]]);
}
