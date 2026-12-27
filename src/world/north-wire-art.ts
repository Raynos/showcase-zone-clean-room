import * as THREE from 'three';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import { cloth, pixelText } from './props';

const post = { color: 0x855333, layer: T.TIMBER, emit: .09 };
const iron = { color: 0x333943, layer: T.METAL };
const brass = { color: 0xf0ae4c, layer: T.BRASS, emit: .21 };
const enamel = { color: 0x137374, layer: T.METAL, emit: .16 };
const orange = { color: 0xe74d1d, layer: T.METAL, emit: .23 };
const ivory = { color: 0xffe1a6, emit: .28 };
const hemp = { color: 0xefab4a, layer: T.CANVAS, emit: .38 };
const hub: [number, number, number] = [Math.PI / 2, 0, 0];
type Point = [number, number, number];

// Outside the padded end of the zipline. Both brackets bed into the
// existing east post at (-32.2, -14.16), above the market passage.
export const SLOT = { x: -31.45, y: 5.01, z: -13.88 };
export const PIVOT = new THREE.Vector3(-20.85, .99, -12.34);
export const wireHeight = (u: number) => 5.53 + u * (.34 + .70 * u);

function mast(g: Geo, crew: boolean) {
  // The two shoes straddle the broken boards and bear on the corner posts.
  g.at(-20.54, 0, -13.14, .07, () => {
    for (const side of [-1, 1]) {
      const z = side * .584;
      g.box(.185, .24, .19, { ...iron, at: [0, 1.38, z] });
      g.beam([0, 1.4, z], [0, 3.23, .24], .143, .143, post);
      g.box(.2, .06, .2, { ...brass, at: [0, 1.46, z] });
    }
    g.box(.184, 3.91, .176, { ...post, at: [0, 3.62, .24] });
    for (const z of [-.584, .584]) g.beam([0, 1.68, z], [.48, 1.37, z], .074, .08, iron);
    g.box(.156, .135, 1.36, { ...iron, at: [0, 1.64, 0] });
    for (const y of [1.78, 2.96, 3.27, 4.87, 5.52]) {
      g.box(.225, .096, .213, { ...brass, at: [0, y, .24] });
    }
    g.box(.84, .124, .17, { ...iron, at: [-.18, 5.35, .24] });
    g.beam([0, 4.78, .24], [-.53, 5.35, .24], .085, .09, post);
    g.cyl(.162, .162, .256, 12, { ...brass, at: [0, 5.49, .24], rot: hub });
    g.cyl(.069, .069, .32, 8, { ...iron, at: [0, 5.49, .24], rot: hub });
    // A cut-down signal flag and the rigger's tally. His name stays on it
    // even on the last night, when there is nobody at the controls.
    g.cyl(.028, .034, .95, 6, { ...iron, at: [0, 5.94, .24] });
    g.at(0, 6.32, .24, .36, () => cloth(g, 1.02, .56, crew ? 0x13a896 : 0xdd4a25, 'flag', .23, ivory.color));
    g.at(.13, 2.73, .46, .55, () => {
      g.box(1.02, .435, .091, { ...brass, bevel: .028 });
      g.box(.954, .364, .105, crew ? enamel : iron);
      g.at(0, 0, .054, 0, () => pixelText(g, 'HOB', .052, ivory));
      for (const x of [-.411, .411]) g.box(.046, .046, .02, { ...brass, at: [x, 0, .059] });
      for (const y of [-.128, .128]) g.box(.19, .055, .19, { ...iron, at: [0, y, -.145] });
      if (crew) {
        for (const x of [-.31, .31]) g.box(.043, .21, .044, { ...iron, at: [x, -.262, 0] });
        g.at(0, -.42, 0, 0, () => {
          g.box(.85, .241, .086, brass);
          g.at(0, 0, .044, 0, () => pixelText(g, 'CREW', .031, iron));
        });
      }
    });
  });
  // The winch spans the near shaft. Keep the controls to the left of
  // Pike's red wheel brake, even when the whole refit has come in.
  g.at(PIVOT.x, PIVOT.y, PIVOT.z, Math.PI, () => {
    g.box(.45, .32, .32, { ...iron, at: [0, .04, .12] });
    g.cyl(.131, .131, .47, 10, { ...enamel, rot: [0, 0, Math.PI / 2] });
    for (const x of [-.25, .25]) g.cyl(.14, .14, .061, 10, { ...brass, at: [x, 0, 0], rot: [0, 0, Math.PI / 2] });
    g.box(.57, .08, .17, { ...iron, at: [-.026, .24, .215] });
    for (const x of [-.26,.26]) {
      g.beam([x, .17, .119], [x, .466, .233], .058, .108, iron);
      g.beam([x, .17, .351], [x, .466, .233], .058, .108, iron);
    }
    g.beam([-.2, .41, .12], [-.32, 2.22, .55], .032, .032, hemp);
  });
}

function chute(g: Geo) {
  g.at(SLOT.x, SLOT.y, SLOT.z, 0, () => {
    // Open rim, dark throat and a sloped delivery box below it. The
    // parcel clears the lip before dropping out of the grab.
    for (const s of [-1, 1]) {
      g.box(.075, .82, .94, { ...enamel, at: [.429 * s, -.41, 0] });
      g.box(.79, .82, .075, { ...enamel, at: [0, -.41, .429 * s] });
      g.box(.105, .117, .989, { ...brass, at: [.438 * s, -.057, 0] });
      g.box(.77, .117, .105, { ...brass, at: [0, -.057, .438 * s] });
      g.beam([-.78, -1.48, -.26], [.39, -.85, s * .34], .11, .095, post);
      g.beam([-.8, -.42, -.27], [.44, -.83, s * .34], .12, .1, iron);
    }
    g.box(.81, .062, .81, { ...iron, at: [0, -.69, 0] });
    g.box(.96, .126, .955, { ...iron, at: [0, -.79, 0] });
    for (const yaw of [0, Math.PI / 2]) {
      g.at(0, -.414, 0, yaw, () => {
        for (const s of [-1, 1]) g.beam([s * .227, .092, .474], [0, -.104, .474], .066, .033, ivory);
      });
    }
  });
}

export function wireFrame(mark: THREE.Vector3, crew: boolean) {
  const g = new Geo();
  mast(g, crew);
  chute(g);
  const pin = (u: number): Point => [mark.x + (SLOT.x - mark.x) * u, wireHeight(u), mark.z + (SLOT.z - mark.z) * u];
  const start = -.176, end = 1.08, cable: Point[] = [];
  for (let i = 0; i <= 14; ++i) cable.push(pin(start + (end - start) * i / 14));
  g.tube(cable, .038, 6, { ...iron, div: 18 });
  const [x, y, z] = pin(end);
  g.box(.2, .29, .43, { ...iron, at: [x, y, z - .16] });
  g.cyl(.134, .134, .23, 10, { ...brass, at: [x, y, z], rot: hub });
  return g.build();
}

function part(name: string, build: (g: Geo) => void) {
  const g = new Geo();
  build(g);
  const m = g.mesh(worldMat(), false);
  m.name = name;
  return m;
}

export function movingWire() {
  const drum = part('Line drum', g => {
    const axle: Point = [0, 0, Math.PI / 2];
    g.cyl(.158, .158, .41, 12, { ...hemp, color: 0xc97927, rot: axle });
    for (let i = -3; i <= 3; ++i) {
      g.cyl(.168, .168, .04, 12, { ...hemp, at: [i * .058, 0, 0], rot: axle });
    }
    for (const s of [-1, 1]) {
      g.cyl(.205, .205, .045, 12, { ...iron, at: [s * .22, 0, 0], rot: axle });
      g.cyl(.064, .064, .085, 8, { ...brass, at: [s * .271, 0, 0], rot: axle });
      g.box(.02, .312, .049, { ...orange, at: [s * .244, 0, 0] });
    }
    g.box(.412, .024, .03, { ...ivory, at: [0, 0, .163] });
  });
  drum.position.set(PIVOT.x, PIVOT.y + .47, PIVOT.z - .233);
  const trolley = part('North Wire trolley', g => {
    for (const x of [-.234, .234]) {
      g.cyl(.141, .141, .19, 12, { ...iron, at: [x, .15, 0], rot: hub });
      for (const s of [-1, 1]) {
        g.box(.108, .37, .062, { ...enamel, at: [x, -.012, .127 * s] });
        g.cyl(.068, .068, .049, 8, { ...brass, at: [x, .15, .152 * s], rot: hub });
      }
    }
    g.box(.81, .261, .368, { ...orange, at: [0, -.217, 0], bevel: .037 });
    for (const x of [-.25, -.065, .122]) g.box(.078, .237, .376, { ...ivory, at: [x, -.214, 0], rot: [0, 0, -.4] });
    g.cyl(.164, .164, .298, 10, { ...iron, at: [0, -.323, 0], rot: hub });
    g.cyl(.078, .078, .335, 8, { ...brass, at: [0, -.323, 0], rot: hub });
    g.box(.536, .056, .276, { ...iron, at: [0, .315, 0] });
    g.cyl(.068, .103, .132, 8, { color: 0xffab39, emit: 1.6, at: [0, .41, 0] });
    g.cyl(.09, .09, .032, 8, { ...brass, at: [0, .489, 0] });
  });
  const rope = part('Hob’s line', g => {
    for (const x of [-.068, .068]) g.cyl(.018, .018, 1, 6, { ...hemp, at: [x, -.5, 0] });
  });
  const grab = part('Parcel grab', g => {
    g.box(.585, .104, .256, { ...enamel, at: [0, .059, 0], bevel: .012 });
    for (const s of [-1, 1]) {
      g.box(.047, .203, .189, { ...orange, at: [.257 * s, -.08, 0] });
      g.beam([.236 * s, .118, 0], [.076 * s, .214, 0], .052, .114, brass);
    }
    g.cyl(.096, .096, .196, 9, { ...iron, at: [0, .172, 0], rot: hub });
    g.cyl(.047, .047, .229, 8, { ...brass, at: [0, .172, 0], rot: hub });
  });
  const handle = part('Hob’s lever', g => {
    g.box(.042, .97, .044, { ...iron, at: [0, .485, 0] });
    g.box(.169, .23, .088, { ...orange, at: [0, .932, 0], bevel: .018 });
  });
  return { trolley, rope, grab, handle, drum };
}
