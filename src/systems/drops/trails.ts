import * as THREE from 'three';
import { Geo } from '../../gfx/geo';
import { worldMat } from '../../gfx/material';
import { T } from '../../gfx/textures';
import { TAU } from '../../core/util';

export interface Trail {
  band: number;
  name: string;
  note: string;
  cargo: Record<string, number>;
  paint: number;
  /** First lantern by the road, relay lantern, then the dispatch box. */
  path: [[number, number], [number, number], [number, number]];
}

// Walkable spurs off the main haul roads. No map pin until the player finds a box.
export const TRAILS: Trail[] = [
  { band: 1, name: 'Seed money', paint: 0xe17435, cargo: { kit: 2, wire: 3 },
    note: '“For new hands. I spent my first pay on a hat and fought the rest of the week in socks.”',
    path: [[65.45, 46.6], [60.05, 49.1], [53.75, 52.1]] },
  { band: 2, name: 'The dry berth', paint: 0x38999f, cargo: { servo: 3, bolt_shock: 6 },
    note: '“If the tide gets this high again, take the good boots off the hook for me.”',
    path: [[58.6, 149.1], [54.4, 153.4], [49.5, 158.3]] },
  { band: 3, name: 'The far eye', paint: 0x487bbe, cargo: { lens: 2, bolt_pierce: 7 },
    note: '“Through the small end you can fit the entire town on a fingernail.”',
    path: [[197, 128.2], [202.9, 127.8], [209.9, 127.3]] },
  { band: 4, name: 'Banked embers', paint: 0xc8442e, cargo: { cell: 2, bolt_blast: 6 },
    note: '“One tap means hot. Two taps means very hot. The third tap cost me a glove.”',
    path: [[172.5, -13.1], [173.9, -18.9], [175.5, -25.8]] },
  { band: 5, name: 'Last spool', paint: 0x478775, cargo: { core: 1, wire: 8 },
    note: '“Leave a loop for the next hand. Nobody likes starting a shift with a knot.”',
    path: [[176.61, -119.78], [170.81, -121.08], [163.91, -122.48]] },
  { band: 6, name: 'The storm jar', paint: 0x8661ae, cargo: { core: 1, cell: 3 },
    note: '“I caught a whole storm in here once. You could hear the rain in it for days.”',
    path: [[52.1, -140], [51.1, -145.9], [50, -152.8]] },
];

const brass = 0xe2ab5e, dark = 0x344049, ivory = 0xffebc1, amber = 0xffbc4f;
const flat: [number, number, number] = [Math.PI / 2, 0, 0];

/** A pair of winged brass lamps, arrows made of folded enamel plates,
 * and the local crew's cargo on top of a mail drum. One static draw per trail. */
export function trailModel(t: Trail, points: THREE.Vector3[]) {
  const g = new Geo(), [start, mid, box] = points;
  const yaw = Math.atan2(box.x - start.x, box.z - start.z);
  for (const p of [start, mid]) {
    g.push().translate(p.x, p.y, p.z).rotateY(yaw);
    const h = p === start ? 2.05 : 1.55;
    g.mat(dark, T.METAL).cyl(.049, .082, h + .17, 7, { at: [0, h * .5 - .1, 0] });
    for (const y of [.15, h - .43, h - .3, h + .28]) g.mat(brass, T.BRASS).cyl(.1, .1, .07, 8, { at: [0, y, 0] });
    // Wings rake back. Point and twin cut-away tail can be read from the road in either direction.
    g.mat(t.paint, T.METAL).box(.19, .24, 1.46, { at: [0, h, 0], bevel: .045 });
    for (const sign of [-1, 1]) {
      g.mat(amber, T.FLAT, 1.45).box(.033, .052, 1.24, { at: [sign * .10, h, 0] });
      for (let i = 0; i < 3; i++) {
        const x = sign * (.41 - i * .06);
        g.mat(i === 0 ? ivory : brass, T.BRASS).box(.81 - i * .14, .07, .16, { at: [x, h + .12, -.08 - i * .19], rot: [0, sign * .41, sign * .36], bevel: .024 });
      }
      for (const d of [-1, 1]) g.mat(ivory, T.FLAT, .57).box(.064, .1, .49, { at: [sign * .108, h + d * .127, .59], rot: [d * .60, 0, 0] });
      g.mat(t.paint, T.CANVAS).box(.09, .49, .14, { at: [sign * .1, h + .14, -.64], rot: [-.59, 0, sign * .28] });
    }
    g.mat(amber, T.FLAT, 2.2).ico(.18, 1, { at: [0, h + .12, .28] });
    g.mat(brass, T.BRASS).cone(.14, .33, 8, { at: [0, h, .85], rot: flat });
    g.pop();
  }
  g.push().translate(box.x, box.y, box.z).rotateY(yaw + Math.PI);
  g.mat(dark, T.METAL).cyl(.44, .51, .35, 8, { at: [0, .015, 0] });
  g.mat(t.paint, T.METAL).cyl(.39, .42, .89, 12, { at: [0, .59, 0], grad: .58 });
  for (const y of [.19, .32, .94, 1.07]) g.mat(brass, T.BRASS).cyl(.45, .45, .059, 12, { at: [0, y, 0] });
  for (let i = 0; i < 4; i++) {
    g.push().rotateY(i * Math.PI / 2);
    g.mat(0x241e1a).box(.42, .19, .07, { at: [0, .67, .39], bevel: .024 });
    g.mat(brass, T.BRASS).box(.44, .044, .15, { at: [0, .79, .417], rot: [.21, 0, 0] });
    g.mat(ivory, T.TILE).box(.22, .038, .034, { at: [0, .48, .405] });
    g.pop();
  }
  g.mat(dark, T.METAL).cyl(.33, .46, .135, 12, { at: [0, 1.16, 0] });
  g.translate(0, 1.22, 0);
  switch (t.band) {
    case 1: // A tiny seed chest with a sprout poking through a split.
      g.mat(0xbe915f, T.CRATE).box(.54, .4, .5, { at: [0, .2, 0], bevel: .035, uv: 'fit' });
      for (const s of [-1, 1]) {
        g.mat(dark, T.METAL).box(.071, .42, .52, { at: [.18 * s, .2, 0] });
        g.mat(0x95be59).ico(.16, 1, { at: [s * .105, .5, 0], rot: [0, 0, s * .57], scale: [1, .37, .5] });
      }
      break;
    case 2: // Cork life ring
      g.mat(0xe66738, T.CANVAS).torus(.32, .106, 8, 20, { at: [0, .36, 0] });
      for (let i = 0; i < 4; ++i) g.mat(ivory, T.CANVAS).torus(.32, .114, 8, 4, { arc: .33, at: [0, .36, 0], rot: [0, 0, i * TAU / 4 - .165] });
      break;
    case 3: // Brass sighting scope
      g.mat(brass, T.BRASS).cyl(.075, .17, .31, 8, { at: [0, .16, 0] });
      g.translate(0, .45, 0).rotateY(.6).rotateX(1.28);
      g.cyl(.22, .098, .74, 10);
      g.mat(0x73deff, T.FLAT, .8).cyl(.18, .18, .05, 12, { at: [0, .38, 0] });
      break;
    case 4: // Hot crucible
      g.mat(dark, T.METAL).cyl(.32, .2, .42, 10, { at: [0, .21, 0] });
      g.mat(0xff6a16, T.FLAT, 2.2).cyl(.269, .26, .02, 10, { at: [0, .42, 0] });
      for (let i = 0; i < 7; ++i) g.ico(.115, 0, { at: [.17 * Math.cos(i), .46, .17 * Math.sin(i)], color: 0x59271c, emit: .1 });
      break;
    case 5: // Cable reel
      g.mat(0xc47747, T.BRASS).cyl(.262, .26, .52, 12, { at: [0, .26, 0] });
      for (const h of [.04, .51]) g.mat(dark, T.METAL).cyl(.34, .34, .06, 12, { at: [0, h, 0] });
      for (let i = 0; i < 6; i++) g.mat(0xf1974b, T.BRASS).torus(.255, .036, 5, 14, { at: [0, .11 + .066 * i, 0], rot: flat });
      break;
    case 6: // Leyden jar
      g.mat(0x55deff, T.FLAT, 1.4).cyl(.21, .21, .48, 9, { at: [0, .26, 0] });
      for (const h of [.055, .47]) g.mat(brass, T.BRASS).cyl(.25, .25, .09, 9, { at: [0, h, 0] });
      g.cyl(.035, .035, .24, 8, { at: [0, .62, 0] });
      g.ico(.085, 1, { at: [0, .76, 0] });
  }
  g.pop();
  const mesh = g.mesh(worldMat(), false);
  mesh.name = 'dispatch-' + t.band;
  const parcel = new Geo();
  for (let i = 0; i < 4; i++) {
    parcel.push().rotateY(i * TAU / 4);
    parcel.mat(ivory, T.FLAT, .55).box(.34, .18, .045, { at: [0, .634, .495], rot: [.4, 0, 0] });
    parcel.mat(t.paint).box(.09, .09, .032, { at: [0, .63, .524], rot: [.4, 0, .785] });
    parcel.pop();
  }
  const mail = parcel.mesh(worldMat(), false);
  mail.position.copy(box); mail.rotation.y = yaw;
  return { mesh, mail };
}
