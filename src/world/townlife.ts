import * as THREE from 'three';
import { clamp, lerp, smooth, TAU } from '../core/util';
import type { Game } from '../game';
import { SP } from '../gfx/fx';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import type { Npc } from '../systems/npcs';
import type { Work } from '../systems/npcs/routines';
import { freightParcel, mountHandcart, parcelMark } from './handcart';
import { PAL, TOWN } from './layout';
import { NorthWire } from './north-wire';
import { cloth, gear, stringLights } from './props';

const brass = { color: 0xd9a659, layer: T.BRASS };
const iron = { color: 0x46464a, layer: T.METAL };
const oak = { color: 0x98613a, layer: T.PLANKS };
const paper = { color: 0xf3d9a5, layer: T.CANVAS };
const bunting = [0xd95630, 0x268784, 0xffb440, 0xe8d9ae];
const a = new THREE.Vector3(), b = new THREE.Vector3();
type Point = [number, number, number];

function cargo(g: Geo, kind: Work['kind']) {
  if (kind === 'freight') return freightParcel(g);
  const h = .13;
  g.box(.45, h, .37, { ...oak, uv: 'fit', at: [0, h / 2, 0], bevel: .015 });
  for (const x of [-.17, .17]) g.box(.032, h + .009, .38, { ...iron, at: [x, h / 2, 0] });
  for (const z of [-.19, .19]) g.box(.15, .085, .015, { ...paper, at: [0, h / 2, z] });
  if (kind === 'bread') {
    for (let i = -1; i <= 1; i++) {
      g.sphere(.074, 9, 6, { at: [i * .142, .15, 0], scale: [.95, 1, 2.32], color: 0xd58a3e, grad: .6 });
      for (const z of [-.068, 0, .068]) g.box(.09, .009, .02, { ...paper, at: [i * .142, .217 - Math.abs(z) * .09, z], rot: [0, .35, 0] });
    }
  } else {
    for (const x of [-.13, .12]) g.cyl(.085, .085, .3, 8, { ...iron, at: [x, .156, 0], rot: [Math.PI / 2, 0, 0] });
    g.at(0, .245, 0, 0, () => { g.rotateX(Math.PI / 2); gear(g, .145, 9, .045); });
  }
}

function lantern(g: Geo) {
  g.torus(.086, .012, 4, 10, iron);
  g.cyl(.105, .085, .21, 8, { color: 0xffb751, emit: 1.25, at: [0, -.2, 0] });
  for (const y of [-.31, -.09]) g.cyl(.115, .115, .042, 8, { ...brass, at: [0, y, 0] });
  for (const x of [-.07, .07]) for (const z of [-.07, .07]) g.box(.014, .22, .014, { ...iron, at: [x, -.2, z] });
}

function workpiece(job: Work) {
  const g = new Geo();
  switch (job.kind) {
    case 'lamps': lantern(g); break;
    case 'clock':
      gear(g, .285, 12, .075, brass.color);
      g.cyl(.06, .06, .18, 9, { ...iron, rot: [Math.PI / 2, 0, 0] });
      g.box(.045, .21, .05, { ...iron, at: [0, .095, -.1] });
      g.cyl(.038, .038, .15, 8, { ...oak, at: [0, .195, -.17], rot: [Math.PI / 2, 0, 0] });
      break;
    case 'fruit':
      g.sphere(.11, 9, 6, { color: 0xdf3e1f, scale: [1, .93, 1], grad: .62 });
      g.ico(.042, 0, { color: PAL.green, at: [.038, .105, 0], scale: [1.3, .42, .65], rot: [0, 0, .36] });
      break;
    case 'parts': gear(g, .166, 10, .055); break;
    case 'dispatch':
      g.box(.33, .035, .235, paper);
      g.box(.032, .04, .239, { color: PAL.tealDark });
      g.cyl(.045, .045, .016, 8, { color: 0xb43728, at: [0, .025, 0] });
      break;
    case 'step': case 'basin':
      for (let i = 0; i < 11; i++) g.ico(.054, 0, {
        at: [.21 * Math.sin(i * 7), .011 + i * .0018, .13 * Math.cos(i * 5)],
        rot: [0, i, .08], scale: [1.6, .15, .74], color: i % 2 ? PAL.leafGold : 0xb45529,
      });
      break;
    default: cargo(g, job.kind);
  }
  return g.mesh(worldMat(), false);
}

/** A carried mesh follows its owner's camera and schedule fades. Never
 * apply a character's opacity to the shared town material. */
export function attachHandProp(n: Npc, mesh: THREE.Mesh) {
  const paint = worldMat().instance();
  paint.wholeBodyFade = true;
  mesh.material = paint;
  n.rig!.materials.push(paint);
}

// A freestanding winding jack and the clerk's dispatch box, both tucked
// against the kerb. No new collision shapes or changes to the buildings.
function fixtures() {
  const g = new Geo();
  g.at(-68.73, .05, -4.2, -Math.PI / 2, () => {
    g.box(.8, .13, .38, { ...iron, at: [0, .065, 0] });
    g.box(.52, 1.22, .21, { ...oak, at: [0, .67, 0] });
    for (const y of [.18, .72, 1.28]) g.box(.64, .06, .26, { ...brass, at: [0, y, 0] });
    g.cyl(.326, .326, .11, 14, { ...iron, at: [0, 1.08, -.106], rot: [Math.PI / 2, 0, 0] });
  });
  g.at(-63.7, .05, -4.27, Math.PI, () => {
    g.box(1.16, .88, .53, { ...oak, layer: T.CRATE, uv: 'fit', at: [0, .44, 0] });
    g.box(1.24, .08, .62, { ...iron, at: [0, .92, 0] });
    for (const x of [-.34, .34]) {
      g.box(.38, .072, .275, { ...paper, at: [x, .996, 0] });
      g.box(.035, .076, .28, { color: PAL.teal, at: [x, .996, 0] });
    }
  });
  return g.mesh(worldMat(), false);
}

function along(m: THREE.Mesh, n: Npc, side: number, y: number, fwd: number) {
  const c = Math.cos(n.baseYaw), s = Math.sin(n.baseYaw);
  m.position.set(n.x + side * c + fwd * s, n.y + y, n.z - side * s + fwd * c);
  m.rotation.set(0, n.baseYaw, 0);
}

function delivery(m: THREE.Mesh, n: Npc, job: Work) {
  const back = job.progress >= 1 && job.elapsed >= job.period / 2;
  m.rotation.y = parcelMark(job, back, m.position);
  if (!job.lift) return;
  // Keep the tray level even as the shoulders and hands rock with each stride.
  if (n.lod < 2) {
    n.rig!.sockets.handR.getWorldPosition(a); n.rig!.sockets.handL.getWorldPosition(b);
    if (job.action === 'carry') a.lerp(b, .5);
    a.y -= job.kind === 'freight' ? .12 : .05;
    a.y = Math.max(a.y, .055);
    a.x += Math.sin(n.yaw) * .06; a.z += Math.cos(n.yaw) * .06;
  } else a.set(n.x + .4 * Math.sin(n.yaw), n.y + n.height * .54, n.z + .4 * Math.cos(n.yaw));
  m.position.lerp(a, job.lift);
  m.rotation.y = n.yaw;
}

function work(game: Game, m: THREE.Mesh, n: Npc, job: Work) {
  const k = job.progress;
  switch (job.kind) {
    case 'lamps': {
      n.rig!.sockets.handL.getWorldPosition(m.position);
      m.rotation.set(0, n.yaw, .15 * Math.sin(n.gait * TAU));
      // A wick catches at contact and settles as Wim moves on.
      const glow = smooth(.3, .42, job.t) * (1 - smooth(.6, 1, job.t));
      if (glow > 0 && !n.watching) {
        a.set(n.x, 3.76, -4.13);
        game.fx.spot(a, { sprite: SP.HALO, color: 0xffc35c, glow: .56 * glow, size: 2.1 });
        game.fx.spot(a, { sprite: SP.STAR, color: 0xffdda1, glow, size: .78 });
      }
      break;
    }
    case 'clock':
      along(m, n, 0, 1.08, .46);
      m.rotation.z = -k * TAU; break;
    case 'step': case 'basin': {
      const u = job.elapsed / job.period, sweep = Math.floor(u / .18);
      const pile = (sweep + smooth(.28, .72, job.t)) / 4;
      along(m, n, .32 - .76 * Math.min(1, pile), .012, 1.04);
      m.scale.setScalar((1 - smooth(.69, .78, u)) * smooth(0, .055, u));
      break;
    }
    case 'dispatch': case 'fruit': {
      const fruit = job.kind === 'fruit', u = job.elapsed / job.period;
      const lift = smooth(.16, .26, u) * (1 - smooth(.46, .55, u));
      const x = lerp(-.34, .34, smooth(.25, .51, u));
      along(m, n, x, fruit ? 1.33 : 1.053, fruit ? .74 : .61);
      if (lift > 0 && !n.watching) {
        n.rig!.sockets.handR.getWorldPosition(a);
        a.y += fruit ? .04 : -.035;
        m.position.lerp(a, lift);
      }
      m.scale.setScalar(smooth(0, .06, u) * (1 - smooth(.87, 1, u)));
      break;
    }
    case 'parts':
      // Turn the pinion on the bearing lying on the stall, then lay it flat.
      const fold = smooth(.77, 1, k) * smooth(0, .1, 1 - job.elapsed / job.period);
      along(m, n, -.1, 1.24 - .15 * fold, .71);
      m.rotation.z = TAU * k; m.rotation.x = Math.PI / 2 * fold; break;
    default: delivery(m, n, job);
  }
}

function partyProp(part: string, index: number) {
  const g = new Geo();
  if (part === 'pennant') {
    g.cyl(.016, .022, .87, 6, { ...oak, at: [0, .24, 0] });
    g.ico(.044, 0, { ...brass, at: [0, .7, 0], emit: .48 });
    g.push().translate(0, .65, 0).rotateY(Math.PI);
    cloth(g, .58, .33, bunting[index % 2], 'flag', .18, PAL.cream);
    g.pop();
  } else {
    g.cyl(.076, .058, .167, 9, { ...iron, at: [0, .02, 0] });
    g.cyl(.078, .078, .018, 9, { ...brass, at: [0, .105, 0] });
    g.torus(.056, .012, 4, 10, { ...brass, at: [.075, .01, 0] });
  }
  return g.mesh(worldMat(), false);
}

// The yard ties a pennant to the west line after each shift. The last night
// adds paper lanterns along the two side arcs between the existing lamp posts.
function garland(chapter: number, party: boolean, crack: number) {
  const g = new Geo();
  const pole = (deg: number): Point => {
    const r = TOWN.plazaR - 1.6, a = deg * Math.PI / 180;
    return [TOWN.plazaX + r * Math.cos(a), 4.28, r * Math.sin(a)];
  };
  const strand = (start: number, end: number, count: number, pennants: boolean) => {
    const a = pole(start), b = pole(end), yaw = Math.atan2(a[2] - b[2], b[0] - a[0]);
    stringLights(g, a, b, count + 1, .57);
    for (let i = 1; i <= count; i++) {
      if (pennants && i > chapter) break;
      const t = i / (count + 1), y = a[1] - .57 * Math.sin(t * Math.PI);
      g.at(lerp(a[0], b[0], t), y, lerp(a[2], b[2], t), yaw, () => {
        if (pennants) {
          const warning = crack > 0 && crack < 4;
          cloth(g, i % 2 ? .68 : .46, .64, warning ? (i % 2 ? PAL.rust : PAL.amber) : bunting[i % 4], 'banner', .27, PAL.cream);
        } else {
          const color = i % 3 ? 0xff973b : 0x69dac6;
          g.sphere(.155, 8, 5, { at: [0, -.24, 0], color, emit: 1.15, scale: [1, 1.28, 1] });
          for (const y of [-.43, -.06]) g.cyl(.085, .085, .048, 6, { ...brass, at: [0, y, 0] });
          g.cyl(.012, .026, .18, 5, { at: [0, -.54, 0], color: 0xb12d24 });
        }
      });
    }
  };
  strand(140, 220, 13, true);
  if (party) for (const [start, end] of [[75, 105], [105, 140], [220, 255], [255, 285]]) strand(start, end, 6, false);
  return g.mesh(worldMat(), false);
}

/** All the moving scenery belongs to the cast, under its visibility and
 * interior switch. Each job has one reusable moving mesh, with no lights
 * added to the renderer. The cart stays at the kerb between shifts. */
export class TownLife {
  private workers = new Map<Npc, THREE.Mesh>();
  private favors = new Map<Npc, THREE.Mesh>();
  private furniture = fixtures();
  private updateCart: () => void;
  private wire?: NorthWire;
  private line?: THREE.Mesh;
  private chapter = -1; private party = false; private crack = 0;
  constructor(private game: Game, private group: THREE.Group, private list: Npc[]) {
    group.add(this.furniture);
    this.updateCart = mountHandcart(game, group);
    for (const n of list) {
      if (!n.job) continue;
      const m = workpiece(n.job); m.name = 'work-' + n.job.kind; m.visible = false;
      group.add(m); this.workers.set(n, m);
    }
    const hob = list.find(n => n.id === 'folk13'), porter = list.find(n => n.job?.kind === 'freight');
    if (hob && porter) this.wire = new NorthWire(game, group, hob, porter.job!, this.workers.get(porter)!, attachHandProp);
  }
  update(party: boolean, time: number, talk: Npc | null) {
    const { player, state, fx } = this.game, p = player.pos;
    const chapter = clamp(state.flag('shift_chapter'), 0, 13), crack = state.flag('shift_crack');
    if (chapter !== this.chapter || this.party !== party || this.crack !== crack) {
      this.chapter = chapter; this.party = party; this.crack = crack;
      if (this.line) { this.group.remove(this.line); this.line.geometry.dispose(); this.line = undefined; }
      if (chapter || party) {
        this.line = garland(chapter, party, crack); this.group.add(this.line);
      }
    }
    if (this.line) this.line.visible = Math.hypot(p.x - TOWN.plazaX, p.z) < 70;
    this.furniture.visible = Math.hypot(p.x + 66, p.z + 4) < 45;
    this.updateCart();
    for (const [n, m] of this.workers) {
      const job = n.job!;
      m.visible = !!n.rig && !n.guest && !n.hidden && n.fade > .5 && n !== talk && (n.shotK ?? 0) < .5
        && n.dist < (job.lift ? 38 : 18);
      if (m.visible) {
        if (m.material === worldMat() && (job.lift || job.kind === 'lamps' || job.kind === 'fruit' || job.kind === 'dispatch')) {
          attachHandProp(n, m);
        }
        work(this.game, m, n, job);
      }
    }
    this.wire?.update(party, talk);
    for (const m of this.favors.values()) m.visible = false;
    if (!party || Math.hypot(p.x - TOWN.plazaX, p.z) > 42) return;
    for (const n of this.list) {
      const guest = n.guest;
      if (!guest || !n.rig || n === talk || n.lod === 2 || n.fade < .5 || (n.shotK ?? 0) > .5) continue;
      const part = guest.part;
      if (part === 'pennant' || part === 'toast') {
        let m = this.favors.get(n);
        if (!m) {
          m = partyProp(part, this.favors.size);
          attachHandProp(n, m);
          this.favors.set(n, m); this.group.add(m);
        }
        m.visible = true;
        (part === 'toast' ? n.rig.sockets.handL : n.rig.sockets.handR).getWorldPosition(m.position);
        const tilt = part === 'toast' ? -.85 * smooth(.24, .48, guest.t) * (1 - smooth(.62, .76, guest.t)) : .34 * Math.sin(guest.t * TAU * 3.5);
        m.rotation.set(part === 'toast' ? tilt : 0, n.yaw, part === 'toast' ? 0 : tilt, 'YXZ');
      } else if (part === 'confetti' && !talk && !fx.calm) {
        const cycle = Math.floor((time * 2 + guest.place[4]) / 8);
        if (guest.action !== 'wave' || guest.t < .23 || guest.t > .4 || guest.tossed === cycle) continue;
        guest.tossed = cycle;
        n.rig.sockets.handR.getWorldPosition(a);
        fx.emit(a, { sprite: SP.CHIP, colors: bunting, additive: false, count: 18, up: 4.6, speed: [.5, 2.1],
          spin: 5, drag: .86, gravity: 3.1, life: [1.4, 2.3], size: [.064, .13], grow: .66, glow: 1.3 });
      }
    }
  }
}
