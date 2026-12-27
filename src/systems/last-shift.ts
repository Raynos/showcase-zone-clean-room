import * as THREE from 'three';
import { MAIN_QUESTS, QUEST_BY_ID } from '../data/quests';
import { HOB } from '../data/rescue';
import { CONTACT_TIME, STATIONS, type Station } from '../data/shift';
import { CHASE_START, courierLane } from './courier';
import { DockTransfer } from './dock-transfer';
import type { RobotRig } from '../entities/robots/types';
import type { Game } from '../game';
import { fixture, missingCase, yardLine } from '../world/shift-fixtures';
import { mountSurvey } from '../world/survey-sight';
import { mountSpanBench } from '../world/span-bench';
import { GUIDE_IDLE, GUIDE_TARGETS, type Target } from './guide';

const END = { x: 22, z: 1 };
const HOME = { x: -13.5, z: 2.2 };
const _v = new THREE.Vector3();
const range = (a: {x: number; z: number}, b: {x: number; z: number}) => Math.hypot(a.x - b.x, a.z - b.z);

/** The field actions in Last Shift live with the world, independent of the film. */
export class LastShift {
  private elapsed = 0;
  private stops = new Map<string, Target>();
  private scenery: Array<(dt: number) => void> = [];
  private seating: Array<{ at: number; done: () => void }> = [];
  private mite?: RobotRig;
  private cargo?: THREE.Mesh;
  private dock: DockTransfer;
  private propsReady = 0;
  private leaving = 0;
  private x = CHASE_START;

  constructor(private game: Game) {
    const st = game.state;
    this.dock = new DockTransfer(game);
    game.hooks.jackTurning = () => this.elapsed < this.propsReady;
    for (const station of STATIONS) {
      this.scenery.push(fixture(game, station, () => this.next(station), this.dock));
      this.place(station);
    }
    this.scenery.push(yardLine(game));
    this.scenery.push(mountSpanBench(game));
    // Guides resolve the same aprons as the interact system. Never ask the
    // player to stand inside a machine or pursue a vanishing rear waypoint.
    GUIDE_TARGETS.push(key => {
      if (key === 'flag:shift_trail') return this.miteTarget();
      if (key === 'kill:gatecrasher') return { x: 65, z: 74, label: 'Gatecrasher · south gate' };
      if (key === 'kill:big_pallet' && this.dock.driving) {
        return { ...this.stops.get('flag:shift_wedge')!, mapOnly: true };
      }
      const target = this.stops.get(key);
      if (target && key === 'flag:shift_wedge' && this.dock.rescuing) return { ...target, mapOnly: true };
      if (target && key === 'flag:shift_crew') return { ...target, via: game.east?.crewApproach?.() };
      return target ?? null;
    });
    GUIDE_IDLE.push(() => {
      const id = MAIN_QUESTS.find(q => game.quests.status(q) === 'available');
      if (!id) return null;
      const giver = QUEST_BY_ID[id].giver;
      const spot = game.town?.npcs?.find((n: { id: string }) => n.id === giver);
      return spot ? { x: spot.x, z: spot.z, label: game.npcName(giver) } : null;
    });
    game.plateFns.push(() => this.plates());
    st.events.on('flag', ({ key }) => {
      if (key === 'shift_party' && st.flag(key)) {
        game.env.forcedHour = null;
        game.env.hour = 20.5;
      }
      if (key === 'shift_crack' && st.flag(key) <= 3 && st.flag(key) !== 2) {
        game.cameraRig.shake(.46);
        game.haptic(28);
      }
    });
    game.addSystem(this);
  }

  private next(s: Station) {
    const g = this.game;
    if (s.flag === 'shift_wedge' && this.dock.rescuing) return false;
    if (s.flag === 'shift_crew' && (!g.state.flag('gauntlet_clear') || g.combat.checkpoint)) return false;
    if (g.state.d.quests[s.quest]?.state !== 'active' || g.state.flag(s.flag)) return false;
    const q = QUEST_BY_ID[s.quest], prog = g.quests.progress(q);
    return q.objectives.find((o, i) => prog[i] < o.n)?.on === 'flag:' + s.flag;
  }

  private place(s: Station) {
    const g = this.game, st = g.state;
    const { x, z, radius } = s.mark ?? {
      x: s.x + s.apron * Math.sin(s.yaw), z: s.z + s.apron * Math.cos(s.yaw), radius: 2.55,
    };
    const y = s.floor ?? g.terrain.h(x, z), crew = s.flag === 'shift_crew';
    const plate = s.mark || crew ? s.flag : undefined;
    const available = () => !g.interior && this.next(s)
      && (!(s.mark || crew) || !(g.travelling || g.cameraRig.cine || g.panels?.isOpen || g.player.dead));
    this.stops.set('flag:' + s.flag, { x, z, y: y + 2.2, label: s.action, plate });
    const prompt = g.interact.add({
      id: s.flag, label: s.action, icon: s.flag === 'shift_hob' ? 'chat' : 'interact',
      pos: new THREE.Vector3(x, y + .87, z), priority: 3,
      // Egan can stop beside the broken rail. A tracked rescue takes
      // precedence even at the edge of reach while both jobs overlap.
      boost: s.mark ? () => g.quests.tracked === s.quest ? 1.01 : 0 : undefined,
      radius, enabled: available,
      onUse: () => {
        // Recheck after a dismount or departure. A stale prompt cannot
        // pull Hob across the yard, nor can it seat the key during a cast.
        if (!available() || (s.mark && range(g.player.pos, s.mark) > radius)) return;
        if (crew && (range(g.player.pos, { x, z }) > radius || Math.abs(g.player.pos.y - y) > 1.7)) return;
        // The first automatic battery waits for the catch to seat and one
        // short beat to hear it. A player attack still starts the fight.
        if (s.flag === 'shift_props') this.propsReady = this.elapsed + CONTACT_TIME.shift_props! + .56;
        st.setFlag(s.flag);
        st.save();
        const receipt = () => {
          g.hud.log(s.result, 'quest');
          g.hud.toast(s.result, 'quest');
          g.sfx('quest_progress');
        };
        if (s.flag === 'shift_hob' || s.flag === 'shift_wedge') {
          this.dock.start(s.flag, receipt);
          return;
        }
        const travel = CONTACT_TIME[s.flag];
        if (travel) {
          const pos = { x:s.x, y:g.terrain.h(s.x,s.z)+1, z:s.z };
          g.sfx('lever',{pos,vol:.72,pitch:s.flag === 'shift_props' ? .76 : 1.06});
          this.seating.push({at:this.elapsed+travel,done:() => {
            g.sfx('hit_metal_light',{pos,pitch:s.flag === 'shift_props' ? .83 : 1.24});
            receipt();
          }});
          return;
        }
        receipt();
        g.haptic(20);
        g.fx.emit({ x: s.x, y: (s.floor ?? g.terrain.h(s.x, s.z)) + 1.15, z: s.z }, {
          count: 10, speed: [.32, 1.6], up: 1.2, life: [.35, .78], size: [.075, .13],
          color: 0xe4ad65, glow: 1.85, gravity: -1, radius: .24,
        });
      },
    });
    if (s.flag === 'shift_lens') this.scenery.push(mountSurvey(g, s, prompt.pos));
  }

  private miteTarget(): Target {
    const x = Math.min(END.x, Math.max(this.x + 3, this.game.player.pos.x + 5));
    return { x, z: courierLane(x), label: 'Crate 412' };
  }

  private plates() {
    const g = this.game, p = g.player.pos;
    if (g.interior || g.cameraRig.cine) return;
    if (this.mite?.root.visible && !g.state.flag('shift_trail')) {
      const pos = this.mite.root.position;
      if (range(p, pos) < 32) g.hud.plate('courier', _v.set(pos.x, pos.y + 1.74, pos.z), { name: 'Crate 412', cls: 'npc' });
    }
    for (const s of STATIONS) {
      if (range(p, s) > 22 || !this.next(s)) continue;
      // The action chip takes over within reach. Leave both hands and the
      // working end of the timber in view, without a second distance label.
      if ((s.mark || s.flag === 'shift_crew') && g.interact.current?.id === s.flag) continue;
      const target = s.flag === 'shift_hob' ? HOB : s.mark ?? s;
      const y = (s.floor ?? g.terrain.h(target.x, target.z)) + (s.flag === 'shift_stack' ? 3.76 : s.flag === 'shift_props' ? 4.1 : s.flag === 'shift_hob' ? 3.3 : s.flag === 'shift_wedge' ? 1.52 : 2.15);
      g.hud.plate(s.flag, _v.set(target.x, y, target.z), { name: s.action, cls: 'npc', mark: 'y', markText: '!' });
    }
  }

  /** A courier, never a combat target. It stops a few paces ahead and waits
   * through conversation and film. An interrupted pursuit can always
   * be completed by catching up on the east road, including after a reload. */
  private delivery(dt: number) {
    const g = this.game, st = g.state, p = g.player.pos;
    const returned = st.flag('shift_chapter') === 13;
    const chase = st.d.quests.q_welcome?.state === 'active' && !st.flag('shift_trail');
    const live = chase || this.leaving > 0 || returned;
    const visible = live && !g.interior && !g.cameraRig.cine && g.started && Math.abs(p.z) < 65 && p.x < 95 && p.x > -85;
    if (this.mite) this.mite.root.visible = visible;
    if (this.cargo) this.cargo.visible = visible;
    if (!visible) return;
    if (!this.mite) {
      this.mite = g.makeRobot('mite', { variant: 'normal', groundAt: (x, z) => g.terrain.h(x, z) });
      this.mite.root.name = 'relief-mite';
      this.cargo = missingCase();
      g.scene.add(this.mite.root, this.cargo);
      this.x = Math.min(END.x, Math.max(this.x, p.x + 3));
    }
    const rig = this.mite, cargo = this.cargo!;
    const run = !g.panels?.isOpen && !g.player.dead && !g.travelling && g.player.controllable;
    // Both edges of the arch open onto the same road. Heading straight
    // for a guard or drawing aggro on the way through still counts.
    const through = p.x >= END.x - 5.5 && p.x <= END.x + 5.5 && Math.abs(p.z) <= 8.25;
    if (chase && run && through) {
      this.leaving = 3.5;
      st.setFlag('shift_trail');
      st.save();
      g.hud.log('The courier ran past you without striking. A guard mite lifts its lid.', 'quest');
    }
    const goal = this.leaving > 0 ? END.x + 28 : Math.min(END.x, p.x + 9);
    // Touch auto-sprint overtakes a walking courier in the arch. Match
    // eastward travel, braking as the carrier reaches its waiting spot.
    const pace = Math.max(this.leaving > 0 ? 7 : 5.75, Math.min(15, g.player.vel.x + 1));
    const speed = !returned && run && goal > this.x ? Math.min(pace, (goal - this.x) * 2.5) : 0;
    this.x += speed * dt;
    if (this.leaving > 0 && run) this.leaving = Math.max(0, this.leaving - dt);
    const x = returned ? HOME.x + .8 : this.x;
    const z = returned ? HOME.z : courierLane(x);
    const y = g.terrain.h(x, z) + (x < 4 ? .065 : .015);
    rig.root.position.set(x, y, z);
    rig.root.rotation.y = returned ? -Math.PI / 2 : Math.atan2(1, courierLane(x + .5) - courierLane(x - .5));
    rig.update(dt, { time: returned ? 0 : this.elapsed, speed, action: speed ? 'move' : 'idle', t: 0, aimPitch: 0, aimYaw: 0, charge: 0, damage: 0 });
    if (returned) cargo.position.set(HOME.x, .065, HOME.z);
    else cargo.position.set(x, y + .74 + .018 * Math.sin(this.elapsed * 14), z);
  }

  update(dt: number) {
    const g = this.game;
    this.elapsed += dt;
    this.dock.update(dt);
    for (const tick of this.scenery) tick(dt);
    for (let i=this.seating.length-1;i>=0;i--) {
      const step = this.seating[i];
      if (this.elapsed >= step.at) {
        this.seating.splice(i,1);
        step.done();
      }
    }
    this.delivery(dt);
    if (g.state.flag('shift_party') && !g.env.isNight()) g.state.setFlag('shift_party', 0);
  }
}
