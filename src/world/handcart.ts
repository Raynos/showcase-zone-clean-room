import * as THREE from 'three';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import type { Game } from '../game';
import { CART_PARTS } from '../systems/crane-order';
import { screenBusy } from '../systems/intro';
import type { Work } from '../systems/npcs/routines';
import type { State } from '../systems/state';
import { PAL } from './layout';
import { pixelText } from './props';

// Just east of the north meridian. The shafts point back to the parcel
// Dobbin puts down at (-22.15, -13.03), clear of both him and the ring walk.
const X = -19.65, Z = -13.2, YAW = .07;
const iron = { color: 0x333743, layer: T.METAL };
const wood = { color: 0x895035, layer: T.TIMBER, emit: .045 };
const oak = { color: 0xe5a55b, layer: T.TIMBER, emit: .115, grad: .74 };
const brass = { color: 0xf5b557, layer: T.BRASS, emit: .18 };
const enamel = { color: 0x127775, layer: T.METAL, emit: .1 };
const red = { color: 0xe44721, layer: T.METAL, emit: .145 };
const cream = { color: PAL.cream, emit: .1 };
const quarterTurn = Math.PI / 2;

/** Dobbin lowers the parcel to his right, clear of his feet. The hoist
 * takes its pickup point from the same mark, even if his route changes. */
export function parcelMark(job: Work, back: boolean, out: THREE.Vector3) {
  const run = job.post.run!, [x, z] = back ? run.to : run.from;
  const yaw = job.yawAlong + (back ? 0 : Math.PI);
  const s = Math.sin(yaw), c = Math.cos(yaw);
  out.set(x + .45 * s - .12 * c, .055, z + .45 * c + .12 * s);
  return yaw;
}

/** Both the piece in the porter's hands and the ones he has already loaded. */
export function freightParcel(g: Geo) {
  g.box(.45, .31, .37, { color: 0xb47b45, layer: T.CRATE, uv: 'fit', at: [0, .155, 0], bevel: .015, emit: .065 });
  g.box(.46, .03, .376, { ...wood, at: [0, .315, 0] });
  for (const x of [-.17, .17]) g.box(.032, .34, .39, { ...iron, at: [x, .17, 0] });
  g.box(.09, .34, .39, { ...enamel, layer: T.CANVAS, at: [0, .17, 0] });
  for (const z of [-.195, .195]) g.box(.15, .085, .015, { ...cream, layer: T.CANVAS, at: [0, .165, z] });
}

// These are the two faces of the same cart. Local +Z points out from the bed.
function rail(g: Geo, fitted: boolean, whole: boolean, side: number) {
  if (!fitted) {
    // The splintered ends are still nailed to the corner posts.
    for (const end of [-1, 1]) {
      g.push().translate(end * .89, .94, 0).scale(-end, 1, 1).rotateZ(-.23);
      g.extrude([[0, 0], [.45, 0], [.28, .09], [.57, .17], [.31, .19], [.42, .34], [0, .34]], .076, wood);
      g.pop();
    }
    return;
  }
  for (let i = 0; i < 2; i++) {
    const y = 1 + i * .21;
    if (whole) g.box(1.8, .2, .08, { ...oak, at: [0, y, 0], bevel: .009 });
    else {
      g.box(.53, .2, .08, { ...oak, color: 0xad6536, at: [-.635, y, 0] });
      g.box(1.26, .2, .08, { ...oak, at: [.27, y, 0] });
    }
  }
  g.box(1.9, .074, .115, { ...enamel, at: [0, 1.344, 0], bevel: .014 });
  // Mirror the second stencil back so it's legible coming through the gate.
  g.push().translate(.22, 1.323, .068).scale(side, 1, 1);
  g.box(.88, .235, .055, { ...enamel, bevel: .016 });
  g.at(0, 0, .034, 0, () => pixelText(g, 'PIKE', .033, cream));
  for (const x of [-.37, .37]) g.box(.044, .044, .023, { ...brass, at: [x, 0, .032] });
  g.pop();
  if (!whole) {
    g.push().translate(-.36, 1.1, .055).rotateZ(-.31);
    g.box(.22, .44, .038, iron);
    for (const y of [-.14, .14]) g.box(.11, .05, .05, { ...brass, at: [0, y, 0] });
    g.pop();
  }
}

function wheel(g: Geo, band: boolean, whole: boolean) {
  // A square-section felloe under the brass tyre, open between spokes.
  g.lathe([[.588,-.067],[.588,.067],[.494,.067],[.494,-.067],[.588,-.067]], 24,
    { ...wood, uv: 'fit', rot: [quarterTurn, 0, 0] });
  for (let i = 0; i < 5; i++) {
    g.box(.072, 1.024, .076, { ...wood, color: 0xb87238, rot: [0, 0, i * Math.PI / 5] });
  }
  g.cyl(.147, .164, .215, 12, { ...enamel, rot: [quarterTurn, 0, 0] });
  g.cyl(.091, .091, .07, 6, { ...(band ? brass : iron), at: [0, 0, .13], rot: [quarterTurn, 0, 0] });
  g.box(.087, .021, .018, { ...iron, at: [0, 0, .165], rot: [0, 0, .5] });
  if (!band) return;
  g.lathe([[.604,-.085],[.604,.07],[.596,.093],[.574,.099],[.51,.099],[.502,.09],[.502,.06],[.58,.06],[.58,-.085],[.604,-.085]],
    24, { ...brass, uv: 'fit', rot: [quarterTurn, 0, 0] });
  for (let i = 0; i < 8; i++) {
    g.push().rotateZ(i * Math.PI / 4).translate(0, .552, .1);
    if (!whole && (i === 1 || i === 5)) {
      g.box(.24, .133, .055, { ...iron, bevel: .015 });
      for (const x of [-.07, .07]) g.box(.04, .05, .03, { ...cream, at: [x, 0, .03] });
    } else g.box(.038, .038, .018, iron);
    g.pop();
  }
}

function brake(g: Geo, fitted: boolean, whole: boolean) {
  if (!fitted) {
    // Timber scotches against the wheels while the brakes are off.
    g.extrude([[-.64,0],[-.23,0],[-.55,.24],[-.64,.24]], .22, wood);
    return;
  }
  // Each shoe bears on the tread. The linkage ends above the sideboard
  // so the red hand lever reads even from the other side of the square.
  g.beam([-.54, .79, 0], [-.85, 1.52, 0], .082, .09, iron);
  g.beam([-.8, 1.39, 0], [-.9, 1.64, 0], .136, .136, { ...red, bevel: .026 });
  g.cyl(.09, .09, .32, 8, { ...brass, at: [-.664, 1.09, -.057], rot: [quarterTurn, 0, 0] });
  g.push().translate(-.535, .699, 0).rotateZ(-.15);
  g.box(.25, .51, .245, { ...red, bevel: .026 });
  g.box(.07, .423, .217, { ...iron, at: [.127, 0, 0] });
  g.box(.27, whole ? .07 : .155, .268, whole ? cream : iron);
  if (!whole) g.box(.18, .035, .015, { ...brass, at: [0, 0, .14], rot: [0, 0, -.39] });
  for (const y of [-.155, .155]) g.box(.073, .073, .028, { ...brass, at: [0, y, .124] });
  g.pop();
}

function cart(fitted: number, sound: number) {
  const g = new Geo();
  g.cyl(.074, .074, 1.63, 10, { ...iron, at: [.17, .59, 0], rot: [quarterTurn, 0, 0] });
  for (const side of [-1, 1]) {
    g.push().scale(1, 1, side);
    g.box(1.92, .144, .145, { ...wood, at: [0, .719, .475] });
    g.beam([-.84, .71, .475], [-1.93, .898, .385], .092, .106, wood);
    g.beam([-1.66, .852, .407], [-1.98, .91, .381], .126, .125, { ...enamel, bevel: .021 });
    g.beam([-1.64, .848, .409], [-1.70, .86, .404], .136, .135, brass);
    g.box(.114, .664, .124, { ...iron, at: [-.79, .332, .475] });
    g.box(.245, .076, .165, { ...iron, at: [-.79, .038, .475] });
    for (const x of [-.893, .893]) {
      g.box(.115, .66, .145, { ...enamel, at: [x, 1.04, .584] });
      g.box(.138, .09, .165, { ...brass, at: [x, 1.353, .584] });
      for (const y of [.825, 1.228]) g.box(.051, .051, .022, { ...brass, at: [x, y, .662] });
    }
    g.at(0, 0, .575, 0, () => rail(g, fitted >= 1, !!(sound & 1), side));
    g.at(.17, .59, .789, 0, () => wheel(g, fitted >= 3, !!(sound & 4)));
    g.at(0, 0, .789, 0, () => brake(g, fitted >= 2, !!(sound & 2)));
    g.pop();
  }
  for (const x of [-.835, .835]) g.box(.19, .116, 1.22, { ...iron, at: [x, .727, 0] });
  // High tailboard with the porter's name stencilled across the back.
  g.at(.893, 1.12, 0, quarterTurn, () => {
    g.box(1.14, .498, .096, { ...enamel, bevel: .018 });
    for (const y of [-.195, .195]) g.box(1.11, .024, .104, { ...brass, at: [0, y, 0] });
    g.at(0, 0, .052, 0, () => pixelText(g, 'PIKE', .049, cream));
  });
  if (fitted) {
    for (let i = -2; i <= 2; i++) g.box(1.78, .104, .223, { ...oak, at: [0, .843, i * .23], bevel: .009 });
  } else {
    for (const z of [-.39, .39]) g.box(1.76, .086, .202, { ...wood, at: [0, .834, z] });
    g.beam([-.8, .85, 0], [.244, .09, .032], .22, .07, wood);
    for (const s of [-1, 1]) {
      const y = 1.305 + .014 * s;
      g.beam([-.85, y, s * .55], [.85, y, -s * .55], .145, .024, red);
    }
  }
  if (fitted === 3) {
    for (const z of [-.262, .262]) {
      for (const x of [-.34, .34]) g.at(x, .895, z, 0, () => { g.scale(1.28); freightParcel(g); });
      g.at(.25, 1.33, z, 0, () => { g.scale(1.28); freightParcel(g); });
    }
  }
  return g.build();
}

const shipments = (state: State) => Math.max(0, Math.floor(state.flag('haul_sent')));

function inspection(state: State) {
  const sent = shipments(state), sound = state.flag('haul_sound');
  const lines = CART_PARTS.map((name, i) => {
    const repair = sound & (1 << i) ? 'whole' : 'spliced offcuts';
    const condition = i < sent ? repair : i === sent ? 'next' : 'needed';
    return `${name} · <b>${condition}</b>`;
  });
  const remark = state.flag('shift_hob') ? (state.flag('shift_party')
    ? 'Hob’s dancing. North Wire’s on its tea break.'
    : 'Hob rigged your rescue line to the North Wire. I’ve retired from stairs.') : [
    'I can carry the freight or the cart. Pick one.',
    'Takes a load now. Stopping takes a wall.',
    'The brakes work. So does the squeak.',
    'Stops on a penny. Used to take a foot.',
  ][Math.min(3, sent)];
  const wear = sent >= 3 ? 'Next refit · ' + CART_PARTS[sent % 3].toLowerCase() + '<br>' : '';
  return `Dobbin Pike’s handcart<small>“${remark}”</small><small>${lines.join('<br>')}</small>` +
    `<small>${wear}East through Crate Fields, then south to the road crane at Pallet Docks’ north entrance.</small>`;
}

/** One draw and one fixed footprint, even on saves partway through a refit. */
export function mountHandcart(game: Game, group: THREE.Group) {
  const { state } = game;
  // More deliveries can change the next order without changing any geometry.
  const installed = () => Math.min(3, shipments(state));
  const whole = (count: number) => state.flag('haul_sound') & ((1 << count) - 1);
  let fitted = installed(), sound = whole(fitted);
  const mesh = new THREE.Mesh(cart(fitted, sound), worldMat());
  mesh.name = 'Dobbin’s handcart';
  mesh.position.set(X, .05, Z);
  mesh.rotation.y = YAW;
  mesh.receiveShadow = true;
  group.add(mesh);
  game.physics.addBox(X, .66, Z, .96, .61, .805, YAW);
  game.interact.add({
    id: 'dobbin_cart', pos: new THREE.Vector3(X, .95, Z), radius: 2.6, priority: -1,
    icon: 'hammer', label: 'Inspect Dobbin’s cart',
    enabled: () => !game.interior && !game.activeCourse && !screenBusy(game) && !!game.panels?.notice && !game.panels.modalOpen,
    onUse() {
      game.hud.releaseAll();
      game.input.exitPointerLock();
      void game.panels.notice(inspection(state));
    },
  });
  return () => {
    const p = game.player.pos;
    const d = Math.hypot(p.x - X, p.z - Z);
    mesh.visible = d < 48;
    mesh.castShadow = d < 18;
    if (!mesh.visible) return;
    const count = installed(), quality = whole(count);
    if (count === fitted && quality === sound) return;
    fitted = count; sound = quality;
    mesh.geometry.dispose();
    mesh.geometry = cart(fitted, sound);
  };
}
