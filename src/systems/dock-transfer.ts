import { Vector3, type Mesh } from 'three';
import { smooth } from '../core/util';
import { catchPath, CLEAR, CLEAT, DRIVE, HOB, LANDING, SAVE_HOB, SPAN, spanHeight, WEDGE_FACE, WEDGE_HOME } from '../data/rescue';
import type { HumanoidRig } from '../entities/humanoid/types';
import { CREW_ROLL } from '../data/shift';
import type { Game } from '../game';
import { spareWedge } from '../world/shift-fixtures';
import { Rope } from '../world/west/kitB';

type Transfer = 'shift_hob' | 'shift_wedge';
const hand = new Vector3(), end = new Vector3(), point = new Vector3(), last = new Vector3();
const aim = (x: number, z: number, to: { x: number; z: number }) => Math.atan2(to.x - x, to.z - z);
const phase = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const runSpeed = Math.hypot(CLEAR.x-LANDING.x,CLEAR.z-LANDING.z) / (SAVE_HOB.clear-SAVE_HOB.release);

/** The receipt always comes first. Only the physical follow-through is
 * transient. Loading a save puts Hob ashore and the timber on its last stop. */
export class DockTransfer {
  private hob?: HumanoidRig;
  private chock?: Mesh;
  private line?: Rope[];
  private bar?: Rope;
  private elapsed = 0;
  private certified = -Infinity;
  private action?: Transfer;
  private t = 0;
  private releasedAt?: number;
  private grip = new Vector3();
  private cleat = new Vector3();
  private done?: () => void;
  private base: number;

  constructor(private game: Game) {
    this.base = game.terrain.h(SPAN.x, SPAN.z);
    this.cleat.set(CLEAT.x, game.terrain.h(CLEAT.x,CLEAT.z) + CLEAT.height, CLEAT.z);
    game.state.events.on('flag', ({ key }) => {
      if (key === 'shift_crew') this.certified = this.elapsed;
    });
  }

  get driving() { return this.action === 'shift_wedge'; }
  get rescuing() { return this.action === 'shift_hob'; }
  get stroke() {
    if (this.action !== 'shift_wedge') return +!!this.game.state.flag('shift_wedge');
    return .43 * smooth(.22, DRIVE.first, this.t) + .57 * smooth(.69, DRIVE.second, this.t);
  }
  get pitch() {
    const k = this.stroke;
    // The first blow takes up slack. Only the last sixth of travel raises
    // the steel shoe. The shoulder and the key have matching bevels.
    let pitch = -.341 + .015 * Math.max(0, (k - .84) / .16);
    if (this.rescuing) {
      // Spring back as the boots leave the board.
      const a = Math.max(0, this.t - SAVE_HOB.leave);
      pitch += .016 * Math.sin(a * 17) * Math.exp(-a * 4);
    } else if (this.action === 'shift_wedge') {
      const take = Math.max(0, this.t - DRIVE.first);
      pitch += .003 * Math.sin(take * 22) * Math.exp(-take * 10);
      const a = Math.max(0, this.t - DRIVE.second);
      pitch += .009 * Math.sin(a * 19) * Math.exp(-a * 9);
    } else if (!k && this.hob?.root.visible) pitch += .004 * Math.sin(this.elapsed * 3.6);
    return pitch;
  }
  get wedgeX() { return WEDGE_HOME - 1.32 * this.stroke; }

  start(action: Transfer, done: () => void) {
    this.action = action;
    this.t = 0;
    this.releasedAt = undefined;
    this.done = done;
    // Re-use the ordinary, interruptible look assist. The lens never locks
    // and a manual drag wins immediately. Leave free-look and eyes alone.
    const g = this.game, rig = g.cameraRig, p = g.player;
    if (rig.autoFollow && !rig.cine && !rig.fp && !rig.steering && !g.view?.still && !g.combat.busy && !g.mobs.inCombat) {
      const target = this.rescuing ? point.set(HOB.x, this.base + 1.54, HOB.z)
        : point.set(WEDGE_FACE.x, this.base + .35, WEDGE_FACE.z);
      // Stepping directly on the key should never whip the camera around.
      if (Math.hypot(p.pos.x-target.x,p.pos.z-target.z) > .92)
        rig.recenter(hand.copy(p.pos).setY(p.pos.y + 1), p.yaw, target);
    }
  }

  private finish() {
    const done = this.done;
    this.action = this.done = undefined;
    this.line?.forEach(segment => segment.hide());
    this.bar?.hide();
    this.freeHands();
    done?.();
  }

  private freeHands() {
    const p = this.game.player;
    if (p.action === 'castLine' || p.action === 'driveWedge') {
      p.action = null;
      p.faceYaw = null;
    }
  }

  private grit(pos: Vector3, count: number) {
    this.game.fx.emit(pos, {
      count, speed: [.62, 2.6], up: 1.3, life: [.20, .56], size: [.029, .079],
      color: 0xd5a670, glow: 1, gravity: 7.8, radius: .11,
    });
  }

  private advance(dt: number) {
    const g = this.game, p = g.player, from = this.t, pulling = this.rescuing;
    const moving = Math.hypot(g.input.moveX, g.input.moveY) > .29;
    const away = Math.hypot(p.pos.x - SPAN.x, p.pos.z - SPAN.z) > 9.5;
    if (g.interior || g.cameraRig.cine || g.travelling || away || p.dead) {
      this.finish();
      return;
    }
    if (g.panels?.isOpen) return;
    const interrupted = p.mode || p.rolling || p.stunT > 0 || p.downT >= 0 || g.combat.busy || (moving && from > .26);
    if (interrupted && this.releasedAt === undefined) {
      if (!pulling) { this.finish(); return; }
      // A dodge releases Rook's hands. The snubbed line still carries Hob
      // to the ground, and the wedge only opens once he clears its path.
      this.releasedAt = from;
      if (p.rig?.sockets) p.rig.sockets.handL.getWorldPosition(this.grip);
      else this.grip.copy(this.cleat);
      this.freeHands();
    }
    const t = this.t += dt, crossed = (v: number) => from < v && t >= v;
    const duration = pulling ? SAVE_HOB.release : DRIVE.rest;
    if (t < duration && this.releasedAt === undefined) {
      p.action = pulling ? 'castLine' : 'driveWedge';
      p.actionT = t / duration;
      p.faceYaw = aim(p.pos.x, p.pos.z, pulling ? HOB : { x: SPAN.shoe, z: WEDGE_FACE.z });
      if (p.pose) p.pose.drawn = false;
    } else this.freeHands();
    if (pulling) {
      if (crossed(SAVE_HOB.cast)) g.sfx('swing_spear', { vol: .55, pitch: 1.21 });
      if (crossed(SAVE_HOB.catch)) {
        g.sfx('rope_creak', { vol: .87, pitch: 1.18 });
        g.haptic(13);
      }
      if (crossed(SAVE_HOB.leave)) {
        g.sfx('hit_wood', { vol: .64, pitch: .77 });
        this.grit(point.set(HOB.x, this.base + spanHeight(HOB.x, this.pitch), HOB.z), 6);
      }
      if (crossed(SAVE_HOB.land)) {
        g.haptic(28);
        g.cameraRig.shake(.23);
        g.sfx('land_heavy', { pitch: .95 });
        this.grit(point.set(LANDING.x, g.terrain.h(LANDING.x, LANDING.z) + .04, LANDING.z), 14);
      }
      if (t >= SAVE_HOB.release) this.line?.forEach(segment => segment.hide());
      if (t >= SAVE_HOB.clear) this.finish();
    } else {
      if (crossed(DRIVE.first) || crossed(DRIVE.second)) {
        const seated = crossed(DRIVE.second);
        const pos = point.set(SPAN.shoe + this.wedgeX + .4, this.base + .29, SPAN.z + SPAN.track - .21);
        g.sfx('hit_wood', { pos, vol: .93, pitch: seated ? .71 : .96 });
        g.haptic(seated ? 32 : 17);
        g.cameraRig.shake(seated ? .19 : .09);
        this.grit(pos, seated ? 16 : 8);
      }
      if (crossed(.98)) g.sfx('lever', { vol: .55, pitch: .78 });
      if (t >= DRIVE.rest) this.finish();
    }
  }

  /** The two hands stay coupled through the catch. Tension takes out the
   * belly in the line, then the free end comes back as the boots land. */
  private tools() {
    const g = this.game, rig = g.player.rig, t = this.t;
    if (!rig?.sockets || !this.action) return;
    if (!this.rescuing) {
      this.bar ??= new Rope(g.scene, 0x956736, .048, .97);
      rig.sockets.handR.getWorldPosition(hand);
      end.set(SPAN.shoe + this.wedgeX + .56, this.base + .29, SPAN.z + SPAN.track - .02);
      const k = smooth(0, .19, t) * (1 - smooth(.94, DRIVE.rest, t));
      end.lerp(hand, 1 - k);
      this.bar.set(hand, end);
      return;
    }
    if (t >= SAVE_HOB.release) return;
    this.line ??= Array.from({ length: 6 }, () => new Rope(g.scene, 0xefab4a, .022, 1.35));
    if (this.releasedAt === undefined) {
      rig.sockets.handL.getWorldPosition(hand);
      rig.sockets.handR.getWorldPosition(end);
    } else {
      hand.copy(this.grip).lerp(this.cleat, smooth(this.releasedAt,this.releasedAt+.22,t));
      end.copy(hand);
    }
    const flight = phase(t, SAVE_HOB.cast, SAVE_HOB.catch);
    const retract = smooth(SAVE_HOB.land + .08, SAVE_HOB.release, t);
    this.hob!.sockets.handR.getWorldPosition(point);
    end.lerp(point, flight * (1 - retract));
    end.y += 1.14 * flight * (1 - flight);
    const sag = this.releasedAt === undefined
      ? .36 - .34 * smooth(.64, SAVE_HOB.leave, t) + .29 * smooth(1.5, 1.88, t)
      : .12 - .10 * smooth(.64, SAVE_HOB.leave, t);
    last.copy(hand);
    this.line.forEach((segment, i, chain) => {
      const k = (i + 1) / chain.length;
      point.copy(hand).lerp(end, k);
      point.y -= sag * 4 * k * (1 - k);
      segment.set(last, point);
      last.copy(point);
    });
  }

  update(dt: number) {
    const g = this.game, p = g.player.pos;
    this.elapsed += dt;
    if (this.action) this.advance(dt);
    const crew = g.state.d.quests.q_gauntlet?.state === 'active' && !!g.state.flag('gauntlet_clear') && !g.combat.checkpoint;
    const dock = g.state.d.quests.q_bigpallet?.state === 'active' || !!this.action;
    const visible = !g.interior && !g.cameraRig.cine && (crew
      ? Math.hypot(p.x - CREW_ROLL.x, p.z - CREW_ROLL.z) < 42 : dock && Math.hypot(p.x - SPAN.x, p.z - SPAN.z) < 52);
    if (this.hob) this.hob.root.visible = visible;
    if (!visible || !g.human?.makeHumanoid) return;
    if (!this.hob) {
      this.hob = g.human.makeHumanoid({
        kind: 'townsfolk', skin: 0xcf9466, hair: 0x4a3122, hairStyle: 'curly', top: 0x7a5a3a, bottom: 0x3a414b,
        accent: 0xffe066, boots: 0x3a2a1e, hat: 'cap', extra: ['backpack', 'stubble'], height: .95, build: 1.05,
      }) as HumanoidRig;
      this.hob.root.name = 'Hob';
      this.chock = spareWedge();
      this.hob.sockets.handL.add(this.chock);
      g.scene.add(this.hob.root);
    }
    this.chock!.visible = crew || this.stroke === 1;
    const t = this.rescuing ? this.t : g.state.flag('shift_hob') ? SAVE_HOB.clear : 0;
    const launch = this.base + spanHeight(HOB.x, t < SAVE_HOB.leave ? this.pitch : -.341);
    const path = catchPath(t, launch, g.terrain.h(LANDING.x, LANDING.z));
    const step = phase(t, SAVE_HOB.release, SAVE_HOB.clear);
    const x = crew ? CREW_ROLL.x - 1.45 : path.x + (CLEAR.x - LANDING.x) * step;
    const z = crew ? CREW_ROLL.z - .32 : path.z + (CLEAR.z - LANDING.z) * step;
    this.hob.root.position.set(x, crew ? CREW_ROLL.floor : step ? g.terrain.h(x, z) : path.y, z);
    const yaw = Math.PI + .39 - .56 * smooth(.67, 1.15, t)
      - 1.55 * smooth(1.77, 2.13, t) - 2.77 * smooth(2.68, SAVE_HOB.clear, t);
    const turn = this.action === 'shift_wedge' ? smooth(DRIVE.second, DRIVE.rest, this.t) : this.stroke;
    this.hob.root.rotation.y = crew ? CREW_ROLL.yaw - .49 : yaw - turn * .87;
    const running = step > 0 && step < 1, salute = this.elapsed - this.certified;
    this.hob.update(dt, {
      time: this.elapsed, locomotion: path.flying ? 'air' : 'ground', speed: running ? runSpeed : 0, moveX: 0, moveZ: running ? 1 : 0,
      vy: path.vy, landT: path.landT, weapon: 'none', drawn: false,
      action: crew ? (salute < 1.6 ? 'cheer' : null) : t < SAVE_HOB.release ? 'catchLine' : null,
      actionT: crew ? Math.min(1, salute / 1.6) : Math.min(1, t / SAVE_HOB.release),
      aimPitch: 0, lean: 0, rollT: 0, lookYaw: 0, lookPitch: .18, climbPhase: 0,
    });
    this.tools();
  }
}
