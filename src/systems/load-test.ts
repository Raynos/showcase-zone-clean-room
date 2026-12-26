import { MAX_LEVEL, questXp } from '../data/balance';
import { QUEST_BY_ID } from '../data/quests';
import type { Game } from '../game';
import type { State } from './state';

export const LOAD_TEST = 'shift_load_test';
const firstPay = questXp(QUEST_BY_ID.q_heights.level, .25);
export const canTest = (s: State) => s.d.quests.q_bigpallet?.state === 'done';
export const loadTestXp = (s: State) => canTest(s) && !s.flag(LOAD_TEST) && s.d.level < MAX_LEVEL
  ? Math.round(firstPay * s.xpBoost) : 0;

/** The model and the gauge share these dimensions, in metres. The
 * friction brake on the forks gives 8 cm under the full test load. */
export const BED = .39, TRAVEL = .08, SEAT = .12;
export const KEY_LENGTH = .40, KEY_RISE = .124, KEY_RUN = .72;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const approach = (v: number, target: number, step: number) => v + Math.sign(target - v) * Math.min(step, Math.abs(v - target));

export function loadPose(winch: number, wedge: number, withdrawn = 0, catchDrop = 0) {
  // First the crate descends. After contact the chain pays out against
  // the sprung carriage. The wedge can take only the weight it touches.
  const slack = clamp((winch - .65) / .35);
  const tip = SEAT + KEY_LENGTH - KEY_RUN * (1 - wedge);
  const gap = KEY_RISE * (1 - clamp((tip - SEAT) / KEY_LENGTH));
  const bend = Math.min(TRAVEL * slack, gap);
  const sag = Math.min(gap, bend + .044 * catchDrop);
  const forks = clamp(bend / TRAVEL);
  const chainKg = Math.round(1000 * (1 - slack)), forkKg = Math.round(1000 * forks);
  return {
    winch, tip, sag, withdrawn, catchDrop,
    crateY: BED + .108 - sag + .31 * (1 - clamp(winch / .65)),
    chainKg, forkKg, wedgeKg: 1000 - chainKg - forkKg,
  };
}
export type LoadPose = ReturnType<typeof loadPose>;

export interface Bench {
  centre: { x: number; y: number; z: number };
  show(pose: LoadPose): void;
  close(): void;
}
export const workshops = new WeakMap<Game, Bench>();

/** Controls are reversible until the forks are out. A failed pull lands
 * on a safety catch, then springs back without erasing either setting. */
export class LoadTest {
  winch = 0;
  wedge = 0;
  private lowerTo = 0;
  private pushTo = 0;
  private time = 0;
  observed = false;
  phase: 'free' | 'catch' | 'pull' | 'held' = 'free';
  get pose() {
    const out = this.phase === 'pull' || this.phase === 'held' ? 1 - (1 - this.time) ** 2 : 0;
    const drop = this.phase === 'catch' ? Math.sin(Math.PI * Math.sqrt(this.time)) ** 2 : 0;
    return loadPose(this.winch, this.wedge, out, drop);
  }
  set(control: 'winch' | 'wedge', value: number) {
    if (this.phase !== 'free' || !Number.isFinite(value)) return false;
    const target = value > .97 ? 1 : value < .03 ? 0 : value;
    if (control === 'winch') this.lowerTo = target;
    else if (this.observed) this.pushTo = target;
    else return false;
    return true;
  }
  pull() {
    if (this.phase !== 'free') return 'busy';
    if (this.winch < 1 || this.lowerTo < 1) return 'lower';
    this.time = 0;
    this.phase = this.wedge === 1 && this.pushTo === 1 ? 'pull' : 'catch';
    return this.phase;
  }
  advance(dt: number) {
    if (this.phase === 'held') return;
    if (this.phase === 'free') {
      this.winch = approach(this.winch, this.lowerTo, dt * 1.18);
      this.wedge = approach(this.wedge, this.pushTo, dt * 1.56);
      if (this.winch === 1) this.observed = true;
    } else {
      this.time = clamp(this.time + dt / .72);
      if (this.time === 1) this.phase = this.phase === 'catch' ? 'free' : 'held';
    }
  }
  /** An interruption leaves the workbench ready for a fresh experiment.
   * Only the completed demonstration writes anything to the save. */
  signOff(s: State) {
    if (this.phase !== 'held' || !canTest(s) || s.flag(LOAD_TEST)) return 0;
    const earned = loadTestXp(s);
    s.commitReward(() => {
      s.setFlag(LOAD_TEST);
      if (earned) s.addXp(firstPay, 'quest');
    });
    return earned;
  }
}
