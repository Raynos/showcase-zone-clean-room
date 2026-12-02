import { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';

const iron = 0x888b86, brass = 0xd3a660, copper = 0xbc774e;
const horizontal: [number, number, number] = [Math.PI / 2, 0, 0];

/** Ground silhouettes follow the inventory illustrations. Dimensions are in world metres. */
export function salvageGeometry(id: string) {
  const g = new Geo();
  const ring = (radius: number, gauge: number, y: number, color = brass) =>
    g.mat(color, T.BRASS).torus(radius, gauge, 6, 20, { at: [0, y, 0], rot: horizontal });
  if (id === 'scrip' || id === 'cog') {
    g.mat(0xb8985d, T.BRASS).cyl(0.16, 0.16, 0.034, 24);
    ring(0.147, 0.009, 0.016);
    if (id === 'scrip') {
      // The guild stamp is struck on both faces of each coin.
      for (const y of [-0.02, 0.02]) {
        g.mat(brass, T.BRASS).box(0.07, 0.014, 0.07, { at: [0, y, 0], rot: [0, Math.PI / 4, 0] });
        g.box(0.18, 0.009, 0.014, { at: [0, y, 0] });
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5;
        g.box(0.055, 0.036, 0.07, { at: [0.16 * Math.sin(a), 0, 0.16 * Math.cos(a)], rot: [0, a, 0] });
      }
      ring(0.047, 0.013, 0.024);
    }
  } else if (id === 'scrap') {
    g.mat(iron, T.METAL).extrude([[-0.19, -0.14], [0.11, -0.16], [0.22, -0.05], [0.17, 0.15], [-0.16, 0.12]], 0.03, { rot: horizontal });
    g.mat(0xaf7756, T.METAL).box(0.08, 0.025, 0.32, { at: [-0.055, 0.025, 0], rot: [0, 0.26, 0], bevel: 0.008 });
    for (const z of [-0.096, 0.096]) g.mat(iron, T.METAL).cyl(0.024, 0.027, 0.022, 8, { at: [-0.055 + z * 0.26, 0.045, z] });
  } else if (id === 'wire') {
    for (let i = 0; i < 4; i++) ring(0.125 + 0.005 * Math.sin(i), 0.014, i * 0.022, copper);
    g.mat(0x816b4b, T.CANVAS).box(0.048, 0.104, 0.062, { at: [0.123, 0.034, 0], bevel: 0.014 });
  } else if (id === 'lens') {
    g.mat(0x505951, T.METAL).cyl(0.16, 0.15, 0.085, 24);
    g.mat(0x689b91).sphere(0.135, 18, 8, { at: [0, 0.045, 0], scale: [1, 0.27, 1] });
    ring(0.144, 0.014, 0.049);
  } else if (id === 'core' || id === 'cell' || id === 'servo' || id === 'beacon_fuse') {
    const radius = id === 'core' ? 0.16 : 0.12;
    g.mat(id === 'servo' ? 0x68726b : 0xd0bfa0, id === 'servo' ? T.METAL : T.TILE).cyl(radius, radius, 0.22, 12);
    for (const y of [-0.12, 0.12]) g.mat(iron, T.METAL).cyl(radius + 0.012, radius + 0.012, 0.046, 12, { at: [0, y, 0] });
    for (const y of [-0.055, 0, 0.055]) ring(radius, 0.013, y, id === 'core' ? copper : brass);
    g.mat(brass, T.BRASS).cyl(0.043, 0.055, 0.065, 8, { at: [0, 0.165, 0] });
  } else if (id === 'vault_key') {
    g.mat(0x9d7951, T.BRASS).box(0.3, 0.035, 0.15, { bevel: 0.015 });
    g.mat(iron, T.METAL).box(0.065, 0.013, 0.145, { at: [0.086, 0.02, 0] });
  } else if (id.startsWith('bolt_')) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.043;
      g.mat(0xa88e68, T.TIMBER).cyl(0.014, 0.014, 0.31, 7, { at: [x, 0, 0], rot: horizontal });
      g.mat(iron, T.METAL).cone(0.031, 0.095, 5, { at: [x, 0, 0.191], rot: horizontal });
    }
    g.mat(0x815e42, T.CANVAS).box(0.128, 0.045, 0.052, { bevel: 0.009 });
  } else {
    const heart = id === 'heartcrate';
    g.mat(heart ? 0xb17a49 : 0x998965, heart ? T.CRATE : T.CANVAS).box(0.35, 0.21, 0.24, { bevel: 0.038 });
    for (const x of [-0.1, 0.1]) g.mat(heart ? iron : 0x64442e, heart ? T.METAL : T.CANVAS).box(0.04, 0.218, 0.246, { at: [x, 0, 0], bevel: 0.012 });
    g.mat(brass, T.BRASS).box(0.105, 0.05, 0.021, { at: [0, 0.045, 0.12], bevel: 0.006 });
  }
  return g.build();
}
