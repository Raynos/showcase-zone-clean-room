import { Vector3, Group } from 'three';
import type { HumanPose, HumanoidRig } from '../../../entities/humanoid/types';
import type { Game } from '../../../game';
import type { Geo } from '../../../gfx/geo';
import { T } from '../../../gfx/textures';
import { pixelText } from '../../props';
import { dynMesh } from '../kitA';
import { BRASS, IRON, OAK, VERDIGRIS, sheave } from '../millwork';

export const OUTBOX = { x: -107.3, z: 71.3 };
export const PRESS = { x: -217.93, z: 10.24, yaw: -.086, half: 3.25 };
export const RAIL = { x: -112.2, z: -94.2, yaw: -.294, half: 2.62 };
export const KIT = { x: -108.85, z: -153.43 };
export const HAND = { x: -221.45, z: 9.8 };
const pi = Math.PI;
const ink = 0x24363b, paper = 0xffedbc, red = 0xb63c2b;
const bronze = { color: BRASS, layer: T.BRASS };
const enamel = { color: red, layer: T.METAL, emit: .22 };
const timber = { color: OAK, layer: T.TIMBER };
const cream = { color: paper, emit: .55 };

function letter(g: Geo, w: number) {
  g.box(w, w * .63, .035, { ...cream, bevel: .012 });
  for (const side of [-1, 1]) {
    g.beam([0, -.057 * w, .023], [side * .48 * w, w * .28, .023], .039 * w, .014, { color: ink });
  }
  g.cyl(.094 * w, .1 * w, .034, 8, { at: [0, -.057 * w, .05], rot: [pi / 2, 0, 0], ...enamel });
}

function lantern(g: Geo, h: number) {
  g.cyl(.18, .14, .4, 8, { at: [0, h, 0], color: 0xffb454, emit: 2.5 });
  for (const y of [h - .2, h + .2]) g.cyl(.21, .21, .06, 8, { at: [0, y, 0], ...bronze });
  g.cone(.23, .22, 8, { at: [0, h + .34, 0], color: IRON });
}

function box(g: Geo) {
  g.cylUp(.38, .46, .29, 10, { color: IRON });
  g.cyl(.35, .37, 1.38, 10, { at: [0, .92, 0], ...enamel, grad: .55 });
  for (const y of [.32, 1.53]) g.cyl(.41, .43, .08, 10, { at: [0, y, 0], ...bronze });
  g.cone(.48, .31, 10, { at: [0, 1.72, 0], ...enamel });
  for (const a of [0, pi]) g.at(0, 0, 0, a, () => {
    g.box(.48, .09, .12, { at: [0, 1.31, .32], color: ink });
    g.box(.53, .05, .2, { at: [0, 1.39, .34], ...bronze });
    g.at(0, .9, .38, 0, () => letter(g, .5));
    g.at(0, 2.34, .1, 0, () => {
      g.box(1.92, .69, .15, { ...enamel, bevel: .06 });
      g.at(0, 0, .084, 0, () => pixelText(g, 'POST', .087, cream));
    });
  });
  g.cyl(.06, .07, .96, 7, { at: [0, 2.22, 0], ...bronze });
  lantern(g, 2.92);
}

// Both rails are existing solid sections of pasture fence. Nothing here adds
// colliders or changes the stamp used to restore Rook and landed supply drops.
function dressRail(game: Game, rail: typeof PRESS) {
  const { x, z, yaw, half } = rail, g = game.chunks.solid(x, z);
  const y = game.terrain.h(x, z);
  // A pair of worn approaches, kept clear so grass cannot swallow the chalk.
  for (let d = 1; d < 20; d += 2) {
    game.terrain.stories.stamp(x, z + d, d < 11 ? 4.3 : 3.2, { wear: d < 12 ? 1 : .65 }, 52);
  }
  g.at(x, y, z, yaw, () => {
    for (const side of [-1, 1]) {
      const dx = side * (half + .18);
      const foot = game.terrain.h(x + dx * Math.cos(yaw), z - dx * Math.sin(yaw)) - y;
      g.at(dx, foot, 0, 0, () => {
        g.box(.19, 2.66, .21, { at: [0, 1.23, 0], ...timber });
        g.box(.24, 1.11, .25, { at: [0, 1.7, 0], ...enamel });
        g.box(1.28, .88, .09, { at: [side * .56, 2.08, 0], ...enamel });
        g.at(side * .56, 2.08, .12, 0, () => letter(g, .88));
        lantern(g, 2.78);
      });
    }
    for (let i = -4; i <= 4; i++) {
      g.box(2 * half / 9, .19, .13, { at: [i * 2 * half / 9, 1.045, .04], ...(i % 2 ? cream : enamel) });
    }
  });
  // Same double chalk mark and gather distance as the lake jumps.
  for (const d of [6, 7]) for (const s of [-1, 1]) for (let j = 0; j < 6; j++) {
    const u = s * (.15 + .32 * j), v = d + .16 * j;
    const a = x + Math.cos(yaw) * u + Math.sin(yaw) * v, b = z - Math.sin(yaw) * u + Math.cos(yaw) * v;
    g.box(.37, .03, .21, { at: [a, game.terrain.h(a, b) + .1, b], rot: [0, yaw - s * .46, 0], ...(j === 5 ? enamel : cream) });
  }
}

// Mounted on the southwest face of the tank plinth, clear of the trough
// already on the opposite deck. +Z here is away from the tower.
const tap = new Vector3(-106.68, 2.14, -153.85), yaw = -.525;
function fountain(g: Geo) {
  g.box(2.03, .16, .69, { at: [0, -.45, .17], ...timber, bevel: .025 });
  g.box(2.05, .47, .1, { at: [0, -.22, .47], ...timber });
  for (const s of [-1, 1]) {
    g.box(.12, .52, .69, { at: [s * .98, -.23, .17], ...timber });
    g.box(.105, .5, .07, { at: [s * .78, -.23, .55], ...bronze });
    g.box(.14, .97, .13, { at: [s * .74, -.92, .21], ...timber });
  }
  g.box(2.03, .54, .1, { at: [0, -.21, -.03], ...timber });
  g.box(2.13, .07, .14, { at: [0, .02, .48], ...bronze });
  g.cyl(.124, .125, 10.3, 9, { at: [0, 4.75, -.13], color: VERDIGRIS, layer: T.METAL });
  for (const y of [.2, .93, 1.74, 4.25, 6.85, 9.68]) g.cyl(.165, .165, .095, 9, { at: [0, y, -.13], ...bronze });
  g.tube([[0, .91, -.12], [0, .91, .24], [0, .81, .32], [0, .7, .32]], .088, 8, { ...bronze });
  g.tube([[0, 9.8, -.13], [0, 10.1, -.2], [0, 10.15, -1.9], [0, 10.6, -2]], .125, 8, { color: VERDIGRIS, layer: T.METAL });
  g.box(2.72, .89, .2, { at: [0, 2.36, .09], ...bronze, bevel: .066 });
  g.box(2.61, .78, .08, { at: [0, 2.36, .2], ...enamel, bevel: .04 });
  g.at(0, 2.36, .25, 0, () => pixelText(g, 'HORSE TAP', .062, cream));
  lantern(g, 3.06);
}

export function buildPost(game: Game) {
  const { chunks, terrain } = game;
  const { x, z } = OUTBOX;
  terrain.stories.stamp(KIT.x, KIT.z + 1, 4.4, { wear: 1 }, 40);
  terrain.stories.stamp(tap.x, tap.z + .55, 3.2, { wear: 1 }, 60);
  // A short, worn way around each end, to the lever or the tower.
  for (const [cx, cz] of [[-206, 12], [-206, 8], [-107, -91], [-107, -94], [-107, -97]])
    terrain.stories.stamp(cx, cz, 2.85, { wear: .95 }, 38);
  const mailbox = chunks.solid(x, z);
  mailbox.at(x, terrain.h(x, z), z, 2.37, () => box(mailbox));
  dressRail(game, PRESS);
  dressRail(game, RAIL);
  const g = chunks.solid(tap.x, tap.z);
  g.at(tap.x, tap.y, tap.z, yaw, () => fountain(g));
  const h = chunks.solid(HAND.x, HAND.z);
  h.at(HAND.x, terrain.h(HAND.x, HAND.z), HAND.z, pi - .1, () => {
    h.box(.88, .14, .62, { at: [0, .97, .3], ...timber });
    h.box(.62, .07, .44, { at: [0, 1.075, .33], ...bronze });
    h.box(.16, .6, .19, { at: [0, 2.06, .53], color: IRON });
    h.box(.21, .22, .62, { at: [0, 1.89, .28], color: IRON });
    h.at(0, 2.52, .65, 0, () => {
      h.box(2.2, .72, .12, { ...enamel });
      h.at(0, 0, .08, 0, () => pixelText(h, 'STAMP', .077, cream));
    });
  });
}

// Folded red mail pennants show only on the job. These are sight lines,
// not gates. A rider can cut any corner, or take the whole road on foot.
function pennants(game: Game, posts: number[][]) {
  return dynMesh(g => {
    for (const [x, z, angle] of posts) g.at(x, game.terrain.h(x, z), z, angle, () => {
      g.cylUp(.044, .065, 2.72, 6, { ...timber });
      g.box(.97, 1.29, .053, { at: [.45, 1.96, 0], ...enamel });
      g.box(.99, .105, .07, { at: [.45, 2.59, 0], ...cream });
      g.at(.45, 2.06, .075, 0, () => letter(g, .76));
      g.cyl(.1, .093, .28, 7, { at: [0, 2.8, 0], color: paper, emit: 2.4 });
    });
  }, false);
}

function shoe(g: Geo) {
  const shoe: [number, number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const a = pi * (-.69 + 1.38 * i / 12);
    shoe.push([.192 * Math.sin(a), .028 - .247 * Math.cos(a), 0]);
  }
  g.tube(shoe, .044, 5, { color: 0xffbc63, emit: .65 });
}

export function postWorks(game: Game, delivered: number) {
  const meadow = pennants(game, [[-136, 65, 1.4], [-167, 56, 1.2], [-193, 52.8, 1.42], [-221, 46.5, 1.12]]);
  const road = pennants(game, [[-204, .3, -1.5], [-160, -7, -1.45], [-119, -4, -1.3], [-114, -21, -.32], [-110, -58, 0], [-119, -138, .15]]);
  const ram = dynMesh(g => {
    g.cyl(.079, .079, .74, 8, { at: [0, .32, 0], ...bronze });
    g.cyl(.22, .25, .13, 10, { ...enamel });
  });
  ram.position.set(HAND.x, 0, HAND.z - .38);
  const valve = dynMesh(g => sheave(g, .34));
  // A sliding signal on the water tower stays raised after a reload. A
  // second brass shoe on the blue face records the two clean landings.
  const sign = new Group();
  sign.position.set(tap.x, tap.y + 2.38, tap.z);
  sign.rotation.y = yaw;
  const signal = dynMesh(g => {
    g.box(2.66, .81, .085, { at: [0, 0, .32], color: 0x187187, layer: T.METAL, bevel: .04 });
    g.at(0, 0, .37, 0, () => pixelText(g, 'OPEN', .082, cream));
    g.at(-1, 0, .39, 0, () => shoe(g));
  });
  const second = dynMesh(g => g.at(1, 0, .39, 0, () => shoe(g)));
  sign.add(signal, second);
  const stream = dynMesh(g => {
    g.cyl(.069, .102, 1, 8, { at: [0, -.5, 0], color: 0x72cef2, emit: .82 });
    g.cyl(.026, .042, 1, 6, { at: [-.04, -.5, .055], color: paper, emit: .75 });
  }, false);
  const basin = dynMesh(g => {
    g.box(1.86, .047, .39, { color: 0x4eb7db, emit: .42 });
    for (let i = 0; i < 5; i++) g.box(.16, .012, .03, { at: [i * .32 - .67, .025, .09 * Math.cos(i * 4)], ...cream });
  }, false);
  const nozzle = new Vector3(0, .7, .32).applyAxisAngle(new Vector3(0, 1, 0), yaw).add(tap);
  stream.position.copy(nozzle);
  valve.position.set(nozzle.x, tap.y + 1.39, nozzle.z);
  basin.position.copy(nozzle);
  valve.rotation.y = stream.rotation.y = basin.rotation.y = yaw;
  const packet = dynMesh(g => {
    g.box(.32, .24, .08, { ...enamel, bevel: .02 });
    g.at(0, .014, .05, 0, () => letter(g, .25));
  }, false);
  packet.rotation.y = pi;
  packet.position.set(-.19, -.235, -.172);
  game.player.rig?.sockets.back.add(packet);
  game.scene.add(meadow, road, valve, stream, basin, ram, sign);
  const kit: HumanoidRig = game.human.makeHumanoid({
    kind: 'townsfolk', age: 'elder', hair: 0xbab1a4, skin: 0x9f6240, hairStyle: 'bob', hat: 'cap',
    top: 0xac4937, top2: paper, bottom: ink, accent: 0xe4ba6b, outfit: 'overalls', extra: ['glasses', 'toolbelt'],
  });
  const pose: HumanPose = { time: 0, locomotion: 'ground', speed: 0, moveX: 0, moveZ: 0, vy: 0, landT: 9,
    weapon: 'none', drawn: false, action: null, actionT: 0, aimPitch: 0, lean: 0, rollT: 0, lookYaw: 0, lookPitch: 0, climbPhase: 0 };
  kit.root.position.set(KIT.x, game.terrain.h(KIT.x, KIT.z), KIT.z);
  game.scene.add(kit.root);
  const petition = dynMesh(g => g.at(.115, .06, 0, 0, () => letter(g, .29)), false);
  kit.sockets.handR.add(petition);
  let strike = 0, opened = delivered ? 10 : -1, splash = 0;
  const foot = game.terrain.h(HAND.x, HAND.z);
  sign.name = 'Horse tap signal';
  function update(dt: number, carrying: boolean, stamped: boolean) {
    const p = game.player.pos;
    meadow.visible = carrying && !stamped;
    road.visible = carrying && stamped;
    packet.visible = carrying && game.cameraRig.view !== 'first';
    strike = Math.max(0, strike - dt);
    ram.visible = !game.interior && ram.position.distanceToSquared(p) < 52 ** 2;
    ram.position.y = foot + 1.62 - .45 * Math.sin(pi * strike / .42);
    if (opened >= 0) opened += dt;
    const dist = kit.root.position.distanceToSquared(p);
    const near = !game.interior && dist < 46 ** 2;
    kit.root.visible = valve.visible = near;
    sign.visible = !game.interior && dist < 96 ** 2 && opened > .55;
    signal.scale.y = second.scale.y = Math.max(.001, Math.min(1, (opened - .55) * 3));
    second.visible = delivered >= 2;
    petition.visible = opened > .22 && opened < 4.5;
    basin.visible = near && opened > .8;
    stream.visible = near && opened > .55 && opened < 4.2;
    if (!near) return;
    const fill = Math.max(0, Math.min(1, (opened - .8) / 3));
    valve.rotation.z = Math.min(1, Math.max(0, opened - .3) * 2) * pi * 1.5;
    basin.position.y = tap.y - .32 + fill * .28;
    stream.scale.y = Math.min(1.02 - .28 * fill, Math.max(0, (opened - .55) * 4));
    if (stream.visible && opened > .8 && (splash -= dt) <= 0) {
      splash = .14;
      game.fx.emit(basin.position, { count: 5, speed: [.3, 1.1], up: 1.4, size: [.025, .06], life: [.18, .4], gravity: 7, color: 0x94dfff, glow: 1 });
    }
    stream.scale.x = stream.scale.z = 1 + .087 * Math.sin(opened * 23);
    const answering = opened >= 0 && opened < 4.5;
    // Glance at the valve as it opens, then back to the sender.
    kit.root.rotation.y = answering ? .98 * Math.sin(Math.min(1, opened / 1.4) * pi) : 0;
    pose.time += dt;
    pose.action = answering ? opened < 1.1 ? 'interact' : 'talk' : carrying && dist > 36 ? 'wave' : null;
    pose.actionT = pose.action === 'interact' ? opened / 1.1 : pose.time * .56 % 1;
    pose.lookYaw = kit.root.rotation.y > .2 ? .36 : Math.max(-.7, Math.min(.7, Math.atan2(p.x - KIT.x, p.z - KIT.z)));
    kit.update(dt, pose);
  }
  update(0, false, false);
  return {
    update,
    stamp() { strike = .42; game.sfx('tally_stamp'); game.haptic(22); },
    open(level: number) {
      delivered = level;
      opened = 0;
      game.sfx('lever'); game.haptic(32);
      game.sfx('splash', { pos: nozzle, delay: .84 });
      game.sfx('water_lap', { pos: nozzle, delay: 1.4 });
    },
  };
}
