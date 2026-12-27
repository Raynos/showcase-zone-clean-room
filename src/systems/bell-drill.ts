import { Vector3 } from 'three';
import type { Game } from '../game';
import type { Telegraph } from '../gfx/vfx/ground';
import { keyFor } from '../ui/bindings';
import { ROLL_DURATION, ROLL_PROTECTION } from '../data/moves';
import { navigation, pin } from './navigation';
import { BELL_DRILL, BELL_TARGET, BELL_XP, drillXp } from '../data/range';
import { screenBusy } from './intro';

const CHARGE = 1.55, LOCK = ROLL_PROTECTION, REPLY = 7;
type Step = 'idle' | 'watch' | 'roll' | 'reply' | 'early' | 'late' | 'timeout' | 'passed';

/** A harmless version of a guard's wind-up. Read the actual dodge frames,
 * then ring the bell with a fresh hit on any of the five dummies. No free
 * combat charge, no lost health and no changes to a scored western run. */
export class BellDrill {
  private step: Step = 'idle';
  private time = 0;
  private struck = 0;
  private rolled = false;
  private tele: Telegraph | null = null;
  private origin = new Vector3();
  private again = false;

  constructor(private g: Game, private ring: Vector3, private chime: () => void) {
    g.interact.add({
      id: 'range_bell', pos: ring, radius: 6.6, priority: -1, icon: 'dodge',
      enabled: () => this.ready(),
      label: () => {
        const xp = drillXp(g.state);
        return (this.again ? 'Retry roll drill' : 'Roll drill') + (xp ? ' · +' + xp + ' XP' : ' · Practice');
      },
      onUse: () => this.start(),
    });
  }

  private within(r: number) {
    const p = this.g.player.pos;
    return Math.abs(p.y-this.ring.y) < 4 && Math.hypot(p.x-this.ring.x, p.z-this.ring.z) <= r;
  }

  private available() {
    const g = this.g;
    return !g.interior && !g.travelling && !g.activeCourse && !g.player.mode && !g.player.dead &&
      g.player.controllable && !g.combat.inCombat && !screenBusy(g);
  }

  private ready() {
    const { player, combat, quests, state } = this.g;
    // Give the regular training job first use of the ring.
    return !this.live && this.available() && !combat.busy && player.grounded &&
      !player.rolling && player.rollCd <= 0 && quests.status('q_range') !== 'active' &&
      this.within(state.flag(BELL_DRILL) ? 3.2 : 6.6);
  }

  private start() {
    if (!this.ready()) return;
    // The ring is usable from further out than ordinary waypoint arrival.
    if (navigation(this.g).pin === BELL_TARGET) pin(this.g, null);
    this.rolled = false;
    this.struck = 0;
    this.step = 'watch';
    this.g.hud.drillAction = 'wait';
    this.time = CHARGE;
    this.origin.copy(this.g.player.pos);
    this.tele = this.g.fx.telegraph({ shape: 0, x:this.origin.x, y:this.origin.y, z:this.origin.z,
      radius:3.15, dur:CHARGE, hold:true, color:0xff743f });
    this.g.sfx('lever');
  }

  private clear() {
    if (this.tele) this.g.fx.endTelegraph(this.tele);
    this.tele = null;
    this.g.hud.drillAction = null;
  }

  /** Called only for a scored impact on a range dummy. The meter and
   * ordinary damage pipeline still receive the very same hit. */
  hit() {
    if (this.step !== 'reply' || this.g.paused || !this.available() || !this.within(15)) return;
    const g=this.g, st=g.state;
    this.step='passed';
    g.hud.drillAction = 'result';
    this.time=2.1;
    this.again=false;
    const paid=drillXp(st);
    if (!st.flag(BELL_DRILL)) st.commitReward(() => {
      st.setFlag(BELL_DRILL);
      st.addXp(BELL_XP);
    });
    this.struck=paid;
    g.fx.ring(this.ring, 6.8, 0xffdc76, .48, 1.9);
    this.chime();
    g.sfx('ring_pass');
    g.haptic(14);
    g.hud.log('Roll drill complete' + (paid ? ' · +' + paid + ' XP' : ' · Practice'), 'quest');
  }

  get live() { return this.step !== 'idle'; }

  update(dt: number) {
    if (!this.live) return;
    const g=this.g, p=g.player;
    if (!this.available() || !this.within(15)) {
      this.clear(); this.step='idle'; g.hud.clearTimer(this);
      return;
    }
    if (g.paused || dt <= 0) return;
    this.time -= dt;
    if (this.step === 'watch' || this.step === 'roll') {
      if (p.rolling) this.rolled=true;
      if (this.step === 'watch') {
        // As with a charged attack, the warning follows the intended
        // victim until the final cue. Stepping away cannot score a roll.
        this.origin.copy(p.pos);
        this.tele!.mesh.position.set(p.pos.x,p.pos.y+.07,p.pos.z);
        if (this.time <= LOCK) {
          this.step='roll';
          this.chime();
          g.sfx('clock_strike',{vol:.65,pitch:1.7});
          g.haptic(9);
        }
      }
      if (this.time <= 0) {
        this.clear();
        const clean=p.rolling && p.invuln>0 && p.rollT*ROLL_DURATION < LOCK;
        this.step=clean ? 'reply' : this.rolled ? 'early' : 'late';
        this.time=clean ? REPLY : 1.65;
        g.fx.ring(this.origin,3.15,clean ? 0x6bf0cf : 0xff8654,.34,1.9);
        g.sfx(clean ? 'dodge_perfect' : 'crate_bump');
      }
    } else if (this.time <= 0) {
      if (this.step==='reply') { this.step='timeout'; this.time=1.65; }
      else { this.again=this.step!=='passed'; this.step='idle'; g.hud.drillAction=null; g.hud.clearTimer(this); return; }
    }
    g.hud.drillAction=this.step==='watch' ? 'wait' : this.step==='roll' ? 'dodge'
      : this.step==='reply' ? 'hit' : 'result';
    const roll=g.hud.touchUi ? 'Roll' : keyFor('dodge');
    const show=(a:string,b:string,c='')=>g.hud.setTimer(a,b,c, this.tele ? this.time / CHARGE : undefined, this);
    switch(this.step) {
      case 'watch': show('Bell drill','Wait',roll+' at bell'); break;
      case 'roll': show('Bell drill',roll+' now'); break;
      case 'reply': show('Dodged',Math.ceil(this.time)+'s','Hit a dummy'); break;
      case 'early': show('Early','Wait for bell'); break;
      case 'late': show('Miss',roll+' at bell'); break;
      case 'timeout': show('Dodged','Hit back next'); break;
      case 'passed': show('Clean reply',this.struck ? '+'+this.struck+' XP' : 'Passed'); break;
    }
  }
}
