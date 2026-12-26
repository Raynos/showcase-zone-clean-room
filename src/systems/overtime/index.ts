import { afterHours } from '../shift-progress';
import { COURSE_PARS, MEDALS, MEDAL_PAY, medalOf } from '../../data/overtime';
import type { RobotKind } from '../../entities/robots/types';
import type { Game } from '../../game';
import type { Mob, MobOpts } from '../mobs';
import type { Tally } from '../tally';
import { Heroic } from './heroic';
import { HandOver } from './handover';
import { LongShift } from './longshift';
import { otSave } from './save';

/**
 * After hours (data/overtime.ts): what there is to do once the Crate Titan is down. Holds the two
 * activities, the course medals, the one spawn hook they share, and the hand-over: the first time the
 * player is back in the open after the Titan falls, a headline and a tip say where to look.
 */
export class Overtime {
  heroic: Heroic; shift: LongShift;
  /** the ending's hand-over: the return to Brask, then each after-hours offer in the world (handover.ts) */
  hand: HandOver;
  private handT = 0;

  constructor(private game: Game) {
    const g = game;
    this.heroic = new Heroic(g);
    this.shift = new LongShift(g);
    this.hand = new HandOver(g);
    // every robot spawned while an overtime run wants it raised goes through here (systems/mobs.ts calls its own spawn too)
    const mobs = g.mobs as unknown as { spawn(kind: RobotKind, o: MobOpts): Mob };
    const spawn = mobs.spawn.bind(mobs);
    mobs.spawn = (kind, o) => {
      const m = spawn(kind, this.heroic.opts(kind, o));
      this.heroic.post(m);
      return m;
    };
    // course medals: the first time each tier is reached on a course, it pays
    const o = otSave(g);
    const tally = () => (g as unknown as { tally?: Tally }).tally;
    if (!o.medals.__init) {
      // an old save's best runs already hold their medals: noted without paying again (the medal set pays them)
      for (const c of COURSE_PARS) o.medals[c.id] = medalOf(c, tally()?.best(c.id));
      o.medals.__init = 1; g.state.touch();
    }
    g.state.events.on('course', (ev) => {
      const c = COURSE_PARS.find((x) => x.id === ev.id), t = tally();
      if (!c || !t) return;
      const now = medalOf(c, t.best(c.id)), was = o.medals[c.id] ?? 0;
      if (now > was) {
        o.medals[c.id] = now;
        // Even bronze on a pre-V4 save already paid the full new allowance.
        // Keep that money and continue to award records and trophies.
        const purse = 'medal_pay_' + c.id;
        let pay = 0;
        if (!was || g.state.flag(purse)) {
          for (let m = was + 1; m <= now; m++) pay += MEDAL_PAY[m];
          g.state.setFlag(purse, g.state.flag(purse) + pay);
          g.state.addScrip(pay);
        }
        const next = now === 1 ? c.silver : c.gold;
        const goal = now < 3 ? ` · ${MEDALS[now + 1].toLowerCase()} at ${c.score ? next.toLocaleString('en-US') + ' pts' : next + ' s'}` : '';
        const paid = ev.clearPay + pay;
        g.hud.toast(`${MEDALS[now]}: ${c.name}`, 'pb', (paid ? `${paid} scrip` : 'New medal') + goal, 'trophy');
        g.state.events.emit('contentCue', { id: 'medal', tier: now });
        g.state.touch();
      } else if (ev.clearPay) g.hud.toast(c.name, 'good', `First clear · ${ev.clearPay} scrip`, 'trophy');
      if (COURSE_PARS.every((x) => (o.medals[x.id] ?? 0) >= 3)) t.own('ot_golds');
    });
    g.addSystem(this);
  }
  /** Is there anything after hours yet? */
  get open() { return afterHours(this.game.state); }

  /** The hand-over: once, the first time the player is back in the open after the Titan. */
  private handOver() {
    const g = this.game, o = otSave(g);
    o.handed = 1; g.state.touch(); g.state.save();
    g.hud.banner('AFTER HOURS', 'Overtime at the portals · the Long Shift at the gauntlet', 'reward');
    g.state.events.emit('contentCue', { id: 'ah_handover' });
    g.hud.log("After hours: Brask's overtime is open at the vault and arena portals, and the Long Shift at the gauntlet. The Tally Book in the menu keeps the records.", 'quest');
    setTimeout(() => g.hud.tip({ title: 'After hours', text: 'Menu, then Tally: the work and its records', at: 'menu', secs: 9 }), 5200);
  }

  update(dt: number, rdt: number) {
    const g = this.game;
    this.heroic.update(dt, rdt);
    this.shift.update(dt);
    this.hand.update(rdt);
    // (the AFTER HOURS headline waits for Cratefall to be handed in: before that the way back to Brask is the news)
    if (this.hand.offering() && !otSave(g).handed && !g.interior && !g.travelling && g.player.controllable && !g.panels?.current) {
      if ((this.handT += rdt) > 2.5) this.handOver();
    } else this.handT = 0;
  }
}

export function start(game: Game) { (game as unknown as { overtime: Overtime }).overtime = new Overtime(game); }
