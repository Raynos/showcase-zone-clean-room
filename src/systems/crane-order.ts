import { MAX_LEVEL, questXp } from '../data/balance';
import { deliver } from './drops/cargo';
import type { State } from './state';

/** The two controls stand at opposite feet of the road crane. */
export const BRAKE = { id: 'berth_brake', x: 61.55, z: 113.3 } as const;
export const SALVAGE = { id: 'berth_offcut', x: 52.75, z: 113.3 } as const;
export const CART_PARTS = ['Oak boards', 'Brake blocks', 'Brass wheel bands'] as const;
export const JAW = .72;
export const receivingMark = (order: number) => [0, -1.08, .9][order % CART_PARTS.length];

export function craneStop(s: State) {
  if (!s.flag('gate_g12') || s.d.level < 3) return null;
  if (s.flag('haul_fault')) return SALVAGE;
  return s.flag('haul_next') > s.d.playTime ? null : BRAKE;
}

/** A missed lift leaves its own stamped salvage on the quay. The player can
 * go home, fight or reload, but cannot start another order over this one. */
export function splitLoad(s: State, order: number) {
  if (s.flag('haul_sent') !== order || craneStop(s) !== BRAKE) return false;
  s.commitReward(() => s.setFlag('haul_fault', order + 1));
  return true;
}

/** Both outcomes repair the cart. Once it runs, later shipments replace
 * the same three wear parts in turn. A splice remains visible until then. */
export function sendLoad(s: State, order: number, whole: boolean) {
  if (s.flag('haul_sent') !== order || craneStop(s) !== (whole ? BRAKE : SALVAGE)) return;
  const bit = 1 << (order % CART_PARTS.length);
  // Learn the job once, including the longer salvage route. A clean stop
  // pays better in scrip and kits. Repeat orders pay for the cargo quality.
  const repeat = order < 3 ? 240 : 50;
  const base = order === 0 ? questXp(4, 1 / 3) : whole ? repeat : repeat / 2;
  const paid = s.d.level < MAX_LEVEL ? Math.round(base * s.xpBoost) : 0;
  const before = s.count('kit');
  let scrip = 0;
  s.commitReward(() => {
    const mask = s.flag('haul_sound');
    s.setFlag('haul_sound', whole ? mask | bit : mask & ~bit);
    s.setFlag('haul_fault', 0);
    s.setFlag('haul_next', Math.ceil(s.d.playTime + (order < 2 ? 150 : 300)));
    s.setFlag('haul_sent', order + 1);
    scrip = deliver(s, whole ? (order < 3 ? 75 : 25) : 20, order < 3 && whole ? { kit: 1 } : {});
    s.addXp(base);
    s.events.emit('log', { text: `Dobbin signed for ${CART_PARTS[order % 3].toLowerCase()}${whole ? '' : ' (patched)'}. +${scrip} scrip.`, kind: 'loot' });
  });
  return { xp: paid, scrip, kit: s.count('kit') - before };
}

/** The trolley changes direction before the freight, which lags on its
 * falls. A second pair of hands feathers the brake near the receiver. */
export class CraneRun {
  readonly target: number;
  readonly part: string;
  readonly helper: boolean;
  readonly order: number;
  phase: 'ready' | 'running' | 'caught' | 'split' = 'ready';
  private angle = 0;
  private grip = 0;
  private settled = 0;
  private stop = 0;
  constructor(s: State, private gentle: boolean) {
    this.order = s.flag('haul_sent');
    this.part = CART_PARTS[this.order % 3];
    this.helper = s.d.quests.b2_freight?.state === 'done';
    this.target = receivingMark(this.order);
  }
  get cargo() { return -2.12 * Math.cos(this.angle); }
  get aligned() { return Math.abs(this.cargo - this.target) <= JAW; }
  get resting() { return this.settled >= 1; }
  get pose() {
    const t = this.settled, ease = 1 - (1 - t) ** 3;
    const swing = this.gentle ? 0 : -.19 * Math.sin(this.angle) * (1 - ease);
    const catchX = this.phase === 'caught' ? this.target : this.stop;
    const load = (1-ease)*this.cargo + ease*catchX;
    const kick = this.gentle ? 0 : .06 * Math.sin(3 * Math.PI * t) * (1 - t);
    const lift = .35 + (this.phase === 'caught' ? -.35 : .38) * ease + kick;
    return { cart: load - swing, swing, lift, jaw: this.target, hold: this.grip };
  }
  start() {
    if (this.phase !== 'ready') return;
    this.phase = 'running';
  }
  brake() {
    if (this.phase !== 'running') return;
    this.stop = this.cargo;
    this.phase = this.aligned ? 'caught' : 'split';
    return this.phase;
  }
  advance(dt: number) {
    if (this.phase === 'ready') return;
    if (this.phase !== 'running') {
      this.settled = Math.min(1, this.settled + dt / (this.gentle ? .18 : .74));
      this.grip = Math.min(1, this.grip + dt * 4);
      return;
    }
    // Clock is the visible motion. Never race past a jaw on a stalled frame.
    dt = Math.min(.05, dt);
    const grip = this.helper ? Math.min(1, Math.max(0, (1.4 - Math.abs(this.target - this.cargo)) * 1.8)) : 0;
    this.grip += (grip - this.grip) * Math.min(1, dt * 8);
    this.angle += dt * (this.gentle ? .42 : this.order === 0 ? .62 : .77) * (1 - .48 * this.grip);
  }
}
