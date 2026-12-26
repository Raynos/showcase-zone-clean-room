import * as THREE from 'three';
import { clamp01 } from '../core/util';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import { PAL } from './layout';
import { crateBox, pixelText } from './props';

/**
 * The mail flight in Arrival. The little silhouette in the ambient traffic
 * crosses close to the lens here. Give the rotors, load and suspension
 * their own motion. All four impellers share one geometry.
 */
export function inboundFreight() {
  const root = new THREE.Group();
  root.name = 'Last freight';
  const red = { color: 0xb64322, layer: T.METAL };
  const trim = { color: 0xe6b266, layer: T.BRASS };
  const steel = { color: 0x414853, layer: T.METAL };
  const g = new Geo(), prop = new Geo();
  g.box(1.62, .72, 2.85, { ...red, bevel: .15, grad: .65 });
  g.box(1.67, .34, 2.21, { ...steel, at: [0, -.32, -.14], bevel: .08 });
  for (const side of [-1, 1]) {
    g.box(1.66, .79, .14, { ...trim, at: [0, .01, side * .84], bevel: .045 });
    g.box(.25, .61, 1.3, { ...steel, at: [side * .87, .04, 0], bevel: .06 });
    for (let i = 0; i < 5; i++) g.box(.074, .39, .08, { ...trim, at: [side * 1.005, .03, (i - 2) * .2], rot: [.28, 0, 0] });
    g.box(.89, .144, .068, { at: [0, -.04, 1.434 * side], color: side > 0 ? 0xffe7ac : 0xff4a1f, emit: 2 });
    g.box(.62, .22, .12, { ...steel, at: [0, -.53, .8 * side] });
  }
  const axes: THREE.Vector3[] = [];
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const x = 1.99 * side, z = 1.63 * end;
    g.beam([side * .56, .08, end], [x, .14, z], .28, .36, steel);
    g.beam([side * .62, -.33, end * .41], [x, .13, z], .116, .11, trim);
    g.at(x, .16, z, 0, () => {
      g.cyl(1.04, .97, .46, 20, { ...steel, open: true });
      g.cyl(1.054, 1.02, .18, 20, { ...red, open: true, at: [0, .152, 0] });
      g.torus(.979, .055, 5, 20, { ...trim, rot: [Math.PI / 2, 0, 0], at: [0, -.217, 0] });
      g.cyl(.188, .124, .48, 8, { ...trim });
      g.sphere(.107, 6, 4, { color: side === -1 ? 0xff4817 : PAL.cyan, emit: 3, at: [side, -.07, 0] });
    });
    axes.push(new THREE.Vector3(x, .058, z));
  }
  for (let i = 0; i < 5; i++) prop.at(0, 0, 0, i * 2 * Math.PI / 5, () => {
    prop.box(.166, .044, .807, { ...steel, at: [0, 0, .51], rot: [0, 0, .28] });
    prop.box(.17, .045, .114, { ...trim, at: [0, 0, .83], rot: [0, 0, .28] });
  });
  const body = g.mesh(worldMat());
  root.add(body);
  const blades = prop.build();
  const fans = axes.map(pos => {
    const mesh = new THREE.Mesh(blades, worldMat());
    mesh.position.copy(pos);
    body.add(mesh);
    return mesh;
  });
  // A pair of tarred steel wire slings on the hanging crosspiece. Each rope
  // terminates at a corner fitting, so no joint opens when the load swings.
  const h = new Geo();
  crateBox(h, 1.94, 1.44, 1.56, { color: PAL.crate });
  for (const sx of [-1, 1]) {
    h.box(.104, 1.51, 1.61, { ...red, at: [sx * .63, .714, 0] });
    for (const sz of [-1, 1]) {
      h.beam([sx * .16, 3.31, sz * .32], [sx * .63, 1.46, sz * .67], .047, .047, steel);
      h.box(.154, .163, .138, { ...trim, at: [sx * .63, 1.49, sz * .67] });
    }
    h.at(0, .7, sx * .82, sx === 1 ? 0 : Math.PI, () => {
      h.box(.95, .47, .042, { color: 0x213742, layer: T.PLANKS });
      h.push().translate(0, 0, .03);
      pixelText(h, 'MAIL', .049, { color: 0xffe7ab, emit: .27, depth: .012 });
      h.pop();
    });
  }
  const sling = new THREE.Group(), parcel = h.mesh(worldMat());
  sling.position.y = -.42;
  parcel.position.y = -3.31;
  sling.add(parcel);
  body.add(sling);
  const update = (t: number) => {
    root.visible = t < 4;
    if (!root.visible) return;
    const u = clamp01(t * .25);
    root.position.set(-28.5 + 4 * u + 1.3 * Math.sin(u * Math.PI), 29.1 + u * 1.05 + .18 * Math.cos(2.25 * t), 20 - 22 * u);
    body.rotation.set(.067 + .018 * Math.sin(3 * t), Math.PI - .17 - .17 * Math.cos(Math.PI * u), -.076 * Math.cos(1.46 * t), 'YXZ');
    sling.rotation.set(-.067 + .084 * Math.sin(2.22 * t), .23 + .09 * Math.cos(2 * t), .073 * Math.cos(1.46 * t - .55));
    fans.forEach((fan, i) => { fan.rotation.y = (i === 1 || i === 2 ? -1 : 1) * t * 36; });
  };
  update(0);
  return { root, update, dispose() { body.geometry.dispose(); blades.dispose(); parcel.geometry.dispose(); } };
}
