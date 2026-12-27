import * as THREE from 'three';
import { clamp01, lerp, smooth } from '../core/util';
import type { HumanAction, HumanLook, HumanoidRig } from '../entities/humanoid/types';
import type { RobotAction, RobotKind, RobotRig } from '../entities/robots/types';
import type { Game } from '../game';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import { speech } from '../ui/speech';
import { ARENA, PAL, TOWN, VAULT } from '../world/layout';
import { pixelText } from '../world/props';
import { PICKUP, RUN_OUT } from './courier';
import { missingCase } from '../world/shift-fixtures';
import { NORTH_FACE } from '../world/northface';
import { inboundFreight } from '../world/inbound';
import type { Mob } from './mobs';
import { FOLK } from './npcs/cast';
import { SCRIPT, type Line, type Mark, type SceneId } from './scene-script';

const V = THREE.Vector3;
type Tick = (t: number, dt: number) => void;
const hob: HumanLook = {
  kind: 'townsfolk', hairStyle: 'curly', hair: 0x4a3122, skin: 0xcf9466, hat: 'cap',
  top: 0x7a5a3a, bottom: 0x3a414b, accent: 0xffe066, boots: 0x3a2a1e,
  extra: ['backpack', 'stubble'], height: .95, build: 1.05,
};

function label(g: Geo, text: string, y: number, z: number, height: number, color: number = PAL.cream) {
  g.push().translate(0, y, z);
  pixelText(g, text, height / 5, { color, depth: .005, emit: color === PAL.slateDeep ? 0 : .18 });
  g.pop();
}
function robot(r: RobotRig, dt: number, time: number, action: RobotAction, t: number, speed = 0, charge = 0) {
  r.update(dt, { time, speed, action, t, aimPitch: 0, aimYaw: 0, charge, damage: 0 });
}
const voiced = new WeakMap<HumanoidRig, Line>();
function person(r: HumanoidRig, dt: number, time: number, action: HumanAction, progress: number,
  line?: Line, gaze = 0, pitch = 0, nod = 0) {
  // The hands anticipate the first consonant and settle before the next
  // speaker. Only the performer of the current cue samples the voice bus.
  const k = line ? smooth(line[0] - .18, line[0] + .22, time) * (1 - smooth(line[1] - .51, line[1], time)) : 0;
  let jaw = 0;
  if (line && time >= line[0] && time < line[1]) {
    if (speech.jaw) {
      voiced.set(r, line);
      jaw = speech.jaw();
    } else if (voiced.get(r) !== line) {
      // Caption-only performance. Once a recording ends, keep the mouth
      // still for the remainder of its caption instead of resuming chatter.
      jaw = k * (.45 + .28 * Math.sin(time * 21) + .24 * Math.sin(time * 33));
    }
  }
  r.update(dt, {
    time, action, actionT: progress, locomotion: 'ground', speed: 0, moveX: 0, moveZ: 0, vy: 0,
    landT: 10, weapon: 'none', drawn: false, aimPitch: 0, lean: 0, rollT: 0, climbPhase: 0,
    lookYaw: gaze, lookPitch: pitch + .022 * Math.sin(time * 2.1), gesture: line?.[2] === 'Hob' ? 0 : 1, talkK: .04 + .66 * k,
    speak: clamp01(jaw), nod,
  });
}

/** One temporary set per shot sequence. Only scenery is staged here. Neither
 * the actors nor their props have colliders, targets, inventory or triggers. */
export class Stage {
  private anchor = new THREE.Group();
  private root = new THREE.Group();
  private ticks: Tick[] = [];
  private release: Array<() => void> = [];
  private marks = new Map<Mark, THREE.Vector3>();
  private playerVisible?: boolean;
  private previous = -1;

  constructor(private game: Game) {
    this.anchor.name = 'Last Shift';
    this.anchor.add(this.root);
    game.scene.add(this.anchor);
  }
  private mark(name: Mark, point: THREE.Vector3) { this.marks.set(name, point); return point; }
  focus(name: Mark) {
    const point = this.marks.get(name);
    if (!point) throw new Error('Missing camera mark ' + name);
    return point;
  }
  private ground(x: number, z: number) { return new V(x, this.game.terrain.h(x, z), z); }
  private prop(geo: Geo, at: THREE.Vector3) {
    const mesh = geo.mesh(worldMat());
    mesh.position.copy(at);
    this.release.push(() => mesh.geometry.dispose());
    this.root.add(mesh);
    return mesh;
  }
  private rig<R extends RobotRig | HumanoidRig>(rig: R, at: THREE.Vector3, yaw = 0) {
    this.release.push(() => rig.dispose());
    rig.root.position.copy(at);
    rig.root.rotation.y = yaw;
    this.root.add(rig.root);
    return rig;
  }
  private machine(kind: RobotKind, at: THREE.Vector3, scale = 1, yaw = 0) {
    return this.rig(this.game.robotFactory!(kind, { variant: scale > 1 ? 'elite' : 'normal', scale }), at, yaw);
  }
  private actor(look: HumanLook, at: THREE.Vector3, yaw: number) {
    const actor = this.rig<HumanoidRig>(this.game.human.makeHumanoid(look), at, yaw);
    actor.setDetail?.(true);
    for (const m of actor.materials) m.rim.value.w += .08;
    return actor;
  }
  build(id: SceneId, live?: Mob) {
    const g = this.game;
    this.mark('square', new V(TOWN.plazaX, .06, TOWN.plazaZ));
    this.mark('clock', new V(-68.4, 0, 0));
    this.mark('rook', g.player.pos);
    if (id !== 'arrival' && id !== 'titan' && id !== 'release' && id !== 'warden') this.playerVisible = g.player.root.visible;
    switch (id) {
      case 'arrival': this.arrival(); break;
      case 'theft': this.delivery(false); break;
      case 'return': this.delivery(true); this.recount(); this.dance(); break;
      case 'crack': this.fracture(); break;
      case 'span': this.bridge(); break;
      case 'storm': this.shoring(); break;
      case 'order': this.log(); break;
      case 'reliable': this.relief(); break;
      case 'rollcall': this.muster(); break;
      case 'warden': this.exam(live); break;
      case 'titan': case 'release': this.hall(id, live); break;
    }
    // FarCull measures a top-level group from its origin. A small set at the
    // Vault would vanish at low render scales if measured from Brasswick.
    // Keep all marks, sockets and moving props in world coordinates.
    if (this.root.children.length) {
      this.anchor.position.copy(this.root.children[0].position);
      this.root.position.copy(this.anchor.position).negate();
    }
  }
  update(t: number, dt: number) {
    if (this.playerVisible !== undefined) this.game.player.root.visible = false;
    for (const tick of this.ticks) tick(t, dt);
    this.previous = t;
  }
  leaveFrame() {
    this.root.visible = false;
    if (this.playerVisible !== undefined) this.game.player.root.visible = this.playerVisible;
    this.playerVisible = undefined;
  }
  dispose() {
    this.leaveFrame();
    this.anchor.removeFromParent();
    for (const close of this.release) close();
  }

  private arrival() {
    const g = this.game, flight = inboundFreight();
    this.root.add(flight.root);
    this.release.push(flight.dispose);
    const mark = this.mark('odell', new V(-35.6, .04, 3.6));
    const [, reply, answer] = SCRIPT.arrival.lines;
    this.ticks.push((t, dt) => {
      flight.update(t);
      // Use the two live rigs, with the same clothes and weapon the player
      // will see in the hand-off. The regular systems resume on the next tick.
      const yardmaster = g.npcs?.list.find((n: { id: string }) => n.id === 'quest1');
      if (yardmaster) mark.set(yardmaster.x, yardmaster.y, yardmaster.z);
      if (t >= 4 && t < 7.55 && g.player.rig) {
        const glance = smooth(4.62, 5.25, t) - smooth(5.86, 6.7, t);
        person(g.player.rig, dt, t, 'talk', clamp01((t - 4.3) / 3.2), reply, -.12 + .18 * glance,
          -.23 * glance, smooth(6.52, 7.33, t));
      } else if (t >= 7.55 && yardmaster?.rig) {
        person(yardmaster.rig, dt, t, 'talk', clamp01((t - 8) / 3.5), answer, .16 - .2 * smooth(8.27, 9.3, t),
          .08 - .18 * smooth(9.6, 10.7, t), smooth(8.9, 10.4, t));
      }
    });
  }

  // The stamp tilts the same way on both journeys. The forks slide into the
  // case skids, lift, retract, then do exactly the reverse on the last night.
  private delivery(home: boolean) {
    const anchor = home ? new V(-13.5, .065, 2.2) : new V(PICKUP.x, .065, PICKUP.z);
    const mite = this.machine('mite', anchor, 1, home ? -Math.PI / 2 : Math.PI / 2);
    const feet = this.mark('carrier', mite.root.position);
    const load = missingCase();
    this.root.add(load);
    this.release.push(() => load.geometry.dispose());
    const centre = this.mark('parcel', new V());
    const fork = new Geo();
    for (const z of [-.2, .2]) {
      fork.box(1.1, .04, .066, { at: [-.15, .042, z], color: PAL.slateDark, layer: T.METAL });
      fork.box(.07, .26, .07, { at: [-.66, .14, z], color: PAL.amber, layer: T.BRASS });
    }
    const lift = this.prop(fork, anchor);
    lift.rotation.y = home ? Math.PI : 0;
    const hoist = new Geo();
    // Twin brass slides stay attached to the chassis as the fork rises.
    for (const z of [-.2, .2]) {
      hoist.box(.081, 1, .078, { at: [0, .5, z], color: PAL.amber, layer: T.BRASS });
      hoist.box(.1, .14, .1, { at: [0, .93, z], color: PAL.slateDark, layer: T.METAL });
    }
    const ram = this.prop(hoist, anchor);
    const badge = new Geo();
    badge.box(.24, .125, .022, { color: PAL.amber, layer: T.BRASS, bevel: .009 });
    label(badge, 'IV', 0, .015, .086, PAL.slateDeep);
    const stamp = this.prop(badge, anchor);
    stamp.rotation.z = -.24;
    this.ticks.push((t, dt) => {
      const dir = home ? -1 : 1;
      const up = home ? 1 - smooth(4.83, 5.62, t) : smooth(2.46, 3.42, t);
      const inwards = home ? 1 - smooth(4.25, 4.95, t) : smooth(3.18, 3.84, t);
      const approach = home ? 1 - smooth(5.85, 7.34, t) : smooth(.22, 2.42, t);
      const run = home ? 5.48 * (1 - smooth(-.4, 4.43, t)) : RUN_OUT * smooth(3.68, 8, t);
      const reach = (home ? .03 : 1.32) * (1 - approach);
      const x = anchor.x + run - dir * (.77 + reach);
      const speed = dt > 0 ? Math.min(3, Math.abs(feet.x - x) / dt) : 0;
      feet.x = x;
      robot(mite, dt, home ? Math.min(t, 7.55) : t, speed > .08 ? 'move' : 'idle', 0, speed);
      stamp.position.copy(feet);
      stamp.position.y += .44; stamp.position.z += .343;
      load.position.copy(anchor);
      load.position.x += run - dir * .73 * inwards;
      load.position.y += up * (.74 + .018 * Math.sin(t * 14));
      load.rotation.z = dir * up * .035 * Math.sin(t * 6);
      lift.position.copy(load.position);
      lift.position.x -= dir * (reach - .15 * inwards);
      lift.scale.x = 1 - .4 * inwards;
      ram.position.copy(feet);
      ram.position.x += dir * .11;
      ram.position.y += .31;
      ram.scale.y = Math.max(.01, load.position.y + .06 - ram.position.y);
      ram.visible = ram.scale.y > .01;
      if (home) {
        lift.visible = t < 7.34;
        lift.scale.x *= Math.max(.001, 1 - smooth(5.82, 7.34, t));
      }
      centre.copy(load.position); centre.y += .34; centre.z += .24;
      const impact = home ? 5.62 : 2.46;
      if (this.previous < impact && t >= impact) this.game.fx.dust(load.position, 5, .43);
    });
  }

  private recount() {
    const look = FOLK.quest_b1?.look;
    const at = this.mark('clerk', new V(-13.9, .065, 1.15));
    const tally = this.actor(look ?? { kind: 'townsfolk', lead: 'tally', hairStyle: 'curly', top: 0xb0a38b,
      extra: ['glasses', 'toolbelt'], height: .93 }, at, .31);
    this.ticks.push((t, dt) => {
      tally.root.visible = t >= 4.15;
      if (!tally.root.visible) return;
      const line = SCRIPT.return.lines[t < 7.8 ? 1 : 2];
      const glance = smooth(7.93, 8.62, t);
      person(tally, dt, t, 'talk', clamp01((t - line[0]) / (line[1] - line[0])),
        line, .19 - .34 * glance, -.54 + .48 * glance, smooth(8.91, 9.91, t));
    });
  }

  private fracture() {
    const face = this.mark('face', new V(NORTH_FACE.x + 2, NORTH_FACE.y + 13, NORTH_FACE.z - 6));
    const at = new V();
    this.ticks.push(t => {
      if (t < 2 || t > 5.75) return;
      const f = Math.floor((t - 2) * 6);
      if (f === Math.floor((this.previous - 2) * 6)) return;
      at.copy(face); at.y += 13 - f * 1.13; at.x += 3 + 2.4 * Math.sin(f * .5); at.z += 5;
      this.game.fx.dust(at, 4, .84, 0xb39572);
      this.game.fx.smoke(at, 1, .85, 0xa58a76, .48);
    });
  }

  private bridge() {
    const base = this.mark('span', this.ground(71, 144));
    const supports = new Geo(), deck = new Geo(), broken = new Geo();
    for (const x of [-3.3, 3.3]) for (const z of [-.91, .91]) {
      if (x > 0) {
        broken.box(.29, 2.23, .29, { at: [0, 1.115, z], layer: T.PLANKS, color: PAL.woodDark });
        broken.box(.35, .24, .35, { at: [0, 2.11, z], layer: T.METAL, color: PAL.slate });
        supports.box(.36, 1.15, .36, { at: [x, -.45, z], layer: T.TIMBER, color: PAL.wood });
        continue;
      }
      supports.box(.29, 3.56, .29, { at: [x, .5, z], layer: T.PLANKS, color: PAL.woodDark });
      supports.box(.35, .24, .35, { at: [x, 2.17, z], color: PAL.slate, layer: T.METAL });
      supports.beam([x, 1.15, z], [x + Math.sign(x) * .89, 2.26, z], .18, .18, { color: PAL.wood, layer: T.PLANKS });
    }
    this.prop(supports, base);
    const legs = this.prop(broken, base); legs.position.x += 3.3;
    for (let i = 0; i < 17; i++) deck.box(.376, .14, 2.12, { at: [i * .39, -.07, 0], bevel: .016, color: i % 3 ? PAL.wood : PAL.woodLight, layer: T.PLANKS });
    for (const z of [-.82, .82]) deck.box(6.6, .19, .22, { at: [3.1, -.228, z], color: PAL.woodDark, layer: T.PLANKS });
    for (let i = 0; i < 4; i++) deck.box(.1, .83, .1, { at: [i * 2, .39, -.95], color: PAL.woodDark, layer: T.PLANKS });
    deck.box(6.25, .09, .11, { at: [3, .78, -.95], layer: T.PLANKS, color: PAL.wood });
    const hinge = this.prop(deck, base);
    hinge.position.x -= 3.15; hinge.position.y += 2.32;
    const brass = new Geo();
    brass.cyl(.09, .09, .58, 12, { rot: [Math.PI / 2, 0, 0], color: PAL.amber, layer: T.BRASS });
    brass.cyl(.135, .135, .065, 12, { at: [0, 0, .29], rot: [Math.PI / 2, 0, 0], color: PAL.amber });
    brass.cyl(.09, .09, .014, 8, { at: [0, 0, .324], rot: [Math.PI / 2, 0, 0], color: PAL.slateDark });
    brass.box(.112, .024, .01, { at: [0, 0, .332], color: PAL.cream });
    const pin = this.prop(brass, base);
    pin.position.x += 3.3;
    pin.position.y += 2.11;
    const actor = this.actor(hob, base, .28);
    const boot = this.mark('hob', actor.root.position);
    this.ticks.push((t, dt) => {
      const fall = clamp01((t - 2.78) / .7);
      const impact = Math.max(0, t - 3.48);
      const loose = Math.max(0, t - 2.46);
      pin.position.z = base.z + .91 + .38 * smooth(.36, 2.46, t) + Math.min(.54, loose * .85);
      pin.position.y = base.y + Math.max(.135, 2.11 - 4.9 * loose * loose);
      pin.rotation.y = Math.min(.93, loose * 1.45);
      pin.rotation.z = -.36 * smooth(.36, 2.46, t) - Math.min(4.8, loose * 6);
      legs.rotation.z = -.09 * smooth(1.4, 2.65, t) - 1.58 * smooth(2.55, 3.52, t);
      const angle = -.308 * fall ** 2 + .038 * Math.sin(impact * 18) * Math.exp(-impact * 6);
      hinge.rotation.z = angle - .018 * smooth(.25, 2.7, t);
      boot.copy(hinge.position); boot.x += 4.2 * Math.cos(hinge.rotation.z); boot.y += 4.2 * Math.sin(hinge.rotation.z);
      actor.root.rotation.z = hinge.rotation.z * .52;
      if (this.previous < 3.48 && t >= 3.48) this.game.fx.dust(pin.position, 8, .85);
      const stagger = t >= 2.62 && t < 4.4;
      const line = SCRIPT.span.lines[t < 4.4 ? 0 : 1];
      const rise = smooth(3.94, 5.25, t);
      person(actor, dt, t, stagger ? 'stagger' : 'talk', stagger ? (t - 2.62) / 1.78 : clamp01((t - line[0]) / (line[1] - line[0])),
        line, .67 - .8 * rise, -.51 + .49 * rise, smooth(5, 5.89, t));
    });
  }

  private shoring() {
    const line = this.mark('line', this.ground(68, 42));
    const geo = new Geo();
    // Timber crib with rough, overhanging courses of quarry rock.
    for (let row = 0; row < 4; row++) for (let n = 0; n < 5; n++) {
      geo.box(2.63, 1.96, 2.33, { at: [(n - 2) * 2.48 + (row % 2) * .48, row * 1.58, -2.85],
        rot: [.04 * row, Math.sin(n) * .11, .08 * Math.cos(n + row)], bevel: .35, color: row % 2 ? 0x897360 : 0x9a8571, layer: T.ROCK });
    }
    for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) {
      geo.beam([x, -.7, -.52], [x, 3.21, -1.75], .34, .34, { color: PAL.woodDark, layer: T.PLANKS });
      for (const y of [.6, 1.64, 2.6]) geo.box(2.48, .32, .3, { at: [x, y, -.61 - y * .31], layer: T.PLANKS, color: PAL.wood });
    }
    this.prop(geo, line);
    const kinds: RobotKind[] = ['pallet', 'welder', 'riveter', 'welder', 'mite'];
    for (let i = 0; i < kinds.length; i++) {
      const x = line.x + (i - 2) * 1.73;
      const unit = this.machine(kinds[i], line, 1, Math.PI);
      const foot = unit.root.position;
      if (i === 2) this.mark('jack', foot);
      this.ticks.push((t, dt) => {
        const start = i === 2 ? .22 : 2.38 + i * .45;
        const step = smooth(start, start + 1.46, t), press = smooth(start + 1.25, start + 2.28, t);
        const z = line.z + 1.65 - 1.55 * step;
        foot.set(x, this.game.terrain.h(x, z), z);
        unit.root.rotation.x = -.29 * press + .015 * Math.sin(6 * t + i);
        robot(unit, dt, t, step < 1 ? 'move' : 'windup', .49 * press, step > 0 && step < 1 ? 1.4 : 0, .08 * press);
        if (this.previous < start + 1.55 && t >= start + 1.55) this.game.fx.dust(foot, 6, .68);
      });
    }
  }

  private captain(at: THREE.Vector3, facing: number, id: 'order' | 'reliable' | 'rollcall') {
    const brask = this.actor(this.game.human.TOWN_LOOKS.quest3, this.mark('brask', at), facing);
    this.ticks.push((t, dt) => {
      const cue = SCRIPT[id].lines.find(([a, b, who]) => who === 'Brask' && t >= a - .18 && t < b);
      const beat = cue ? clamp01((t - cue[0]) / (cue[1] - cue[0])) : 0;
      const admit = smooth(5.8, 6.38, t) - smooth(7.35, 8.28, t);
      const turn = smooth(6.27, 7.18, t);
      const yaw = id === 'order' ? .33 - .43 * admit : id === 'rollcall' ? -.54 + .68 * turn : .4;
      const pitch = id === 'order' ? -.28 * admit : id === 'rollcall' ? -.18 + .14 * turn : .31 - .23 * smooth(10, 12.5, t);
      person(brask, dt, t, 'talk', beat, cue, yaw, pitch, id === 'reliable' ? smooth(11.55, 12.85, t) : 0);
    });
  }
  private log() {
    const ledger = this.mark('log', this.ground(210, 11));
    ledger.y += 1.46;
    const geo = new Geo();
    geo.box(.95, .73, .08, { layer: T.PLANKS, color: PAL.woodDark, bevel: .032 });
    // Keep the dark ink legible by furnace light, even in a night storm.
    geo.box(.875, .665, .008, { at: [0, 0, .046], layer: T.CANVAS, uv: 'fit', color: PAL.cream, emit: .23 });
    for (const x of [-.39, .39]) for (const y of [-.29, .29])
      geo.cyl(.02, .02, .026, 8, { at: [x, y, .055], rot: [Math.PI / 2, 0, 0], layer: T.BRASS, color: PAL.amber });
    label(geo, 'NORTH GALLERY', .212, .053, .05, PAL.slateDeep);
    label(geo, 'HOLD UNTIL', .082, .053, .069, PAL.slateDeep);
    label(geo, 'RELIEVED', -.014, .053, .083, PAL.slateDeep);
    geo.push().translate(.1, -.195, .058).rotateZ(-.075);
    geo.box(.52, .147, .008, { color: PAL.rust });
    label(geo, 'CPT BRASK', 0, .006, .062);
    geo.pop();
    geo.box(.17, 1.68, .16, { at: [0, -.72, -.12], layer: T.METAL, color: PAL.slate });
    this.prop(geo, ledger);
    this.captain(this.ground(207.6, 11), -.26, 'order');
    const pass = new Geo();
    pass.box(.69, .238, .011, { color: PAL.tealDark, bevel: .004 });
    label(pass, 'RELIEF', 0, .007, .116);
    const card = this.prop(pass, ledger);
    this.ticks.push(t => {
      const k = smooth(8.33, 9.1, t);
      card.visible = t >= 8.33;
      card.position.set(ledger.x, ledger.y - .81 + .587 * k, ledger.z + .104);
      card.rotation.z = .12 - .09 * k;
    });
  }

  private relief() {
    const at = this.mark('reliable', this.ground(140, -165));
    const unit = this.machine('riveter', at, 1.28, -.67);
    this.captain(this.ground(137.5, -163.74), 1.23, 'reliable');
    const brace = new Geo();
    for (const x of [-3.5, 2]) {
      brace.box(.42, 4.75, .42, { at: [x, 1.28, 0], layer: T.TIMBER, color: PAL.wood });
      brace.beam([x, .02, .97], [x, 2.4, 0], .15, .18, { color: PAL.woodDark, layer: T.PLANKS });
      for (const y of [.45, 3.45]) brace.box(.54, .28, .54, { at: [x, y, 0], layer: T.METAL, color: PAL.slate });
    }
    brace.box(6.75, .51, .53, { at: [-.63, 3.8, 0], color: PAL.woodLight, layer: T.TIMBER });
    this.prop(brace, at).position.z -= 1.5;
    this.ticks.push((t, dt) => {
      const release = smooth(9.86, 11.2, t);
      unit.root.rotation.y = -.47 - .23 * smooth(0, 2.8, t) + .39 * release;
      robot(unit, dt, t, release > 0 ? 'recover' : 'idle', release, 0, .42 * (1 - release));
      if (this.previous < 11.19 && t >= 11.19) this.game.fx.smoke(at, 3, .7, 0xa79473, .32);
    });
  }

  private muster() {
    const at = this.mark('foreman', this.ground(78, -118));
    const unit = this.machine('foreman', at, 1, .14);
    const board = this.mark('board', this.ground(80.45, -117.72));
    this.captain(this.ground(81.51, -117.46), -.48, 'rollcall');
    board.y += 1.55;
    const geo = new Geo();
    geo.box(1.32, .94, .115, { color: PAL.tealDark, layer: T.METAL, bevel: .045 });
    for (const x of [-.51, .51]) geo.box(.125, 2.02, .125, { at: [x, -.78, -.125], color: PAL.woodDark, layer: T.TIMBER });
    label(geo, 'BELOW', .277, .066, .139);
    for (let i = -2; i <= 2; i++) {
      geo.box(.04, .077, .08, { at: [.238 * i, .08, .085], color: PAL.amber, layer: T.BRASS });
      geo.box(.052, .045, .02, { at: [.238 * i, .075, .133], color: PAL.slateLight });
    }
    this.prop(geo, board);
    const brass = new Geo();
    brass.box(.44, .24, .037, { at: [0, -.19, 0], layer: T.BRASS, color: PAL.amber, bevel: .013 });
    brass.box(.052, .12, .022, { at: [0, -.02, 0], color: PAL.woodDark });
    // Keep the stamped name off the metal texture's bright rivets.
    brass.box(.406, .154, .009, { at: [0, -.19, .021], color: PAL.slateDeep, bevel: .004 });
    label(brass, 'BRASK', -.19, .028, .079, PAL.cream);
    const tag = this.prop(brass, board); tag.position.y += .08; tag.position.z += .152;
    this.ticks.push((t, dt) => {
      robot(unit, dt, t, t < 3 ? 'roar' : 'idle', clamp01(t / 3), 0, .43 * (1 - smooth(2, 3, t)));
      tag.rotation.z = .63 * Math.sin(t * 7.4) * Math.exp(-Math.max(0, t - 2.9) * .94);
    });
  }

  private exam(live?: Mob) {
    const at = this.mark('warden', live?.pos ?? new V(VAULT.x, VAULT.y + 16, -74));
    if (live) {
      // Its detection radius covers the entire hall. Hold the spawn pose so
      // it cannot advance or start an attack before the player has control.
      this.ticks.push(t => {
        if (live.alive && live.state === 'spawn') live.stT = .74 * smooth(.12, 4.3, t);
      });
      this.release.push(() => {
        if (live.alive && live.state === 'spawn') live.stT = .8;
      });
      return;
    }
    const unit = this.machine('warden', at);
    this.ticks.push((t, dt) => robot(unit, dt, t, t < 4.7 ? 'spawn' : 'idle', smooth(.2, 4.4, t), 0, .74 * smooth(1.25, 3, t)));
  }

  private hall(id: SceneId, live?: Mob) {
    const p = this.mark('titan', live?.pos.clone() ?? new V(ARENA.x, ARENA.y, ARENA.z));
    const unit = live?.rig ?? this.machine('titan', p);
    const core = this.mark('core', p.clone());
    const hand = this.mark('hand', p.clone());
    this.ticks.push((t, dt) => {
      // Match Arena.updateDying's 7.2 s pose on the stretched 10.8 s clock.
      // The live sockets belong to a disposed rig after the last impact.
      const progress = id === 'release' ? clamp01(t * 10.8 / (SCRIPT.release.duration * 7.2)) : 0;
      if (!live) unit.root.visible = progress < 1;
      if (progress >= 1) return;
      if (!live) robot(unit, dt, t, id === 'release' ? 'death' : t >= 10.6 ? 'roar' : 'idle', progress);
      const socket = unit.sockets.handL;
      if (socket) socket.getWorldPosition(hand); else hand.set(p.x + 6, p.y + 6, p.z);
      if (unit.sockets.core) unit.sockets.core.getWorldPosition(core); else core.set(p.x, p.y + 8, p.z);
    });
  }

  private dance() {
    // The real dancers in npcs/routines.ts keep going after a skip.
    this.mark('party', new V(-14.5, .066, 7.4));
    const at = this.mark('hob', new V(-12.3, .066, 8.25));
    const ringer = this.actor(hob, at, -.47);
    this.ticks.push((t, dt) => {
      if (t < 14.2 && this.handBell) return;
      ringer.root.visible = t >= 14.2;
      if (!ringer.root.visible) return;
      const line = SCRIPT.return.lines[4];
      const turn = smooth(15.25, 16.17, t);
      person(ringer, dt, t, 'talk', clamp01((t - 16.06) / 2.86), line, -.65 + .6 * turn, .08 * turn, smooth(17.79, 18.73, t));
    });
    if (this.game.state.flag('shift_bell')) return;
    this.mark('bell', at);
    const brass = new Geo();
    brass.cyl(.025, .024, .225, 9, { at: [0, -.027, 0], color: PAL.woodDark, layer: T.TIMBER });
    brass.cyl(.035, .079, .046, 12, { at: [0, -.139, 0], color: PAL.amber, layer: T.BRASS });
    brass.cyl(.079, .116, .119, 12, { at: [0, -.22, 0], color: PAL.amber, layer: T.BRASS });
    brass.cyl(.116, .147, .038, 12, { at: [0, -.296, 0], color: PAL.cream, layer: T.BRASS });
    brass.cyl(.024, .027, .048, 8, { at: [0, -.335, 0], color: PAL.slateDeep, layer: T.METAL });
    const bell = this.prop(brass, at);
    this.ticks.push((t, dt) => {
      bell.visible = t >= 10.15 && t < 14.2;
      if (t < 14.2) ringer.root.visible = bell.visible;
      if (!bell.visible) return;
      const k = clamp01((t - 10) / 3.9);
      person(ringer, dt, t, 'wave', k);
      ringer.sockets.handR.getWorldPosition(bell.position);
      bell.rotation.z = -.37 + .67 * Math.sin(k * Math.PI * 7 - .68) * smooth(0, .23, k) * (1 - smooth(.7, .93, k));
    });
  }

  get handBell() { return this.marks.has('bell'); }
}
