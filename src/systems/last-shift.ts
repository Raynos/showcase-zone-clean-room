import * as THREE from 'three';
import { MAIN_QUESTS, QUEST_BY_ID } from '../data/quests';
import { HOB, SPAN } from '../data/rescue';
import { CONTACT_TIME, STATIONS, type Station } from '../data/shift';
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
  private leaving = 0;
  private x = -9;

  constructor(private game: Game) {
    const st = game.state;
    this.dock = new DockTransfer(game);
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
    if (g.state.d.quests[s.quest]?.state !== 'active' || g.state.flag(s.flag)) return false;
    const q = QUEST_BY_ID[s.quest], prog = g.quests.progress(q);
    return q.objectives.find((o, i) => prog[i] < o.n)?.on === 'flag:' + s.flag;
  }

  private place(s: Station) {
    const g = this.game, st = g.state;
    const x = s.x + s.apron * Math.sin(s.yaw), z = s.z + s.apron * Math.cos(s.yaw);
    const y = g.terrain.h(x, z);
    const plate = s.flag === 'shift_hob' || s.flag === 'shift_wedge' ? s.flag : undefined;
    this.stops.set('flag:' + s.flag, { x, z, y: y + 2.2, label: s.action, plate });
    const prompt = g.interact.add({
      id: s.flag, label: s.action, icon: s.flag === 'shift_hob' ? 'chat' : 'interact',
      pos: new THREE.Vector3(x, y + .87, z), priority: 3,
      radius: s.flag === 'shift_hob' ? 1.5 : s.flag === 'shift_wedge' ? 1.65 : 2.55,
      enabled: () => !g.interior && this.next(s),
      onUse: () => {
        if (g.interior || !this.next(s)) return;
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
        g.fx.emit({ x: s.x, y: g.terrain.h(s.x, s.z) + 1.15, z: s.z }, {
          count: 10, speed: [.32, 1.6], up: 1.2, life: [.35, .78], size: [.075, .13],
          color: 0xe4ad65, glow: 1.85, gravity: -1, radius: .24,
        });
      },
    });
    if (s.flag === 'shift_lens') this.scenery.push(mountSurvey(g, s, prompt.pos));
  }

  private miteTarget(): Target {
    const x = Math.min(END.x, Math.max(this.x + 3, this.game.player.pos.x + 5));
    return { x, z: x < 0 ? 2.2 : END.z, label: 'Crate 412' };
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
      const y = g.terrain.h(s.x, s.z) + (s.flag === 'shift_stack' ? 3.76 : s.flag === 'shift_props' ? 4.1 : s.flag === 'shift_hob' ? 3.3 : 2.15);
      const target = s.flag === 'shift_hob' ? HOB : s;
      const z = target.z + (s.flag === 'shift_wedge' ? SPAN.track : 0);
      g.hud.plate(s.flag, _v.set(target.x, y, z), { name: s.action, cls: 'npc', mark: 'y', markText: '!' });
    }
  }

  /** A courier, never a combat target. It stops a few paces ahead and waits
   * through conversation, combat and film. An interrupted pursuit can always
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
    const run = !g.panels?.isOpen && !g.player.dead && !g.travelling && g.player.controllable && !g.combat.inCombat;
    if (chase && run && range(p, END) < 5.5) {
      this.leaving = 3.5;
      st.setFlag('shift_trail');
      st.save();
      g.hud.log('The courier ran past you without striking. A guard mite lifts its lid.', 'quest');
    }
    const goal = this.leaving > 0 ? END.x + 28 : Math.min(END.x, p.x + 9);
    const speed = !returned && run && goal > this.x ? Math.min(this.leaving > 0 ? 7 : 5.75, (goal - this.x) * 2.5) : 0;
    this.x += speed * dt;
    if (this.leaving > 0 && run) this.leaving = Math.max(0, this.leaving - dt);
    const x = returned ? HOME.x + .8 : this.x;
    const z = returned ? HOME.z : END.z + 1.2 * Math.min(1, Math.max(0, -x / 9));
    const y = g.terrain.h(x, z) + (x < 4 ? .065 : .015);
    rig.root.position.set(x, y, z);
    rig.root.rotation.y = returned ? -Math.PI / 2 : Math.PI / 2;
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
