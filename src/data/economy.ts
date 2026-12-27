import { ELITES } from './enemies';
import type { State } from '../systems/state';

/** The number is a permanent save id, independent of display order or the quest list. */
function keepsake(slot: number, id: string, name: string, tint: number, detail: string) {
  const elite = ELITES.find(e => e.id === id && e.gate)!;
  return { slot, id, name, tint, detail, source: elite.name, gate: elite.gate!, flag: 'wear_' + id };
}
export const KEEPSAKES = [
  keepsake(1, 'gatecrasher', 'Brood Shell', 0xd46b32, 'A pair of feelers still points the way home.'),
  keepsake(2, 'big_pallet', 'Dock Horns', 0xe6ab44, 'Two lifting forks, bent back and tipped in brass.'),
  keepsake(3, 'plumb_prime', 'Surveyor’s Wings', 0x59b8b8, 'Blue vanes from a high wind gauge.'),
  keepsake(4, 'slag_boss', 'Kiln Visor', 0xc14c3d, 'Smoked glass in a riveted copper hood.'),
  keepsake(5, 'old_reliable', 'Rivet Crown', 0x819bb3, 'Seven steel teeth cut from a flywheel.'),
  keepsake(6, 'foreman', 'Shift Captain', 0x676193, 'A peak of lacquered leather and the last shift badge.'),
];
export type Keepsake = typeof KEEPSAKES[number];
export const WORN = 'wear_slot';
export function wearing(st: State) {
  const slot = st.flag(WORN);
  return KEEPSAKES.find(k => k.slot === slot && st.flag(k.flag) > 0);
}

/** A gate can predate both the current quest and the wardrobe. No pack slot required. */
export function restoreKeepsakes(st: State) {
  const restored: Keepsake[] = [];
  for (const k of KEEPSAKES) {
    if (st.d.kills[k.id] > 0 || st.flag('gate_' + k.gate) || st.flag('shift_relieved_' + k.id)) {
      if (!st.flag(k.flag)) { st.setFlag(k.flag); restored.push(k); }
    }
  }
  return restored;
}
export function changeWear(st: State, slot: number) {
  if (slot !== 0 && !KEEPSAKES.some(k => k.slot === slot && st.flag(k.flag) > 0)) return false;
  if (slot === st.flag(WORN)) return false;
  st.setFlag(WORN, slot);
  st.save();
  return true;
}

// Independent of the story. The strike can be rebuilt before or after the heart arrives.
// One gold buys the drum. The last two repairs compete with the late
// weapon rack, with the final lever a reason to bank the Titan payout.
export const CLOCK = [
  { part: 'Winding drum', cost: 125, work: 'Fit a new drum so the weight can climb.' },
  { part: 'Strike wheel', cost: 1250, work: 'Cut the teeth that count out the hours.' },
  { part: 'Fly governor', cost: 9000, work: 'Space the blows with a pair of brass vanes.' },
  { part: 'Hammer arm', cost: 16500, work: 'Hang a counterweight to lift the hammer clear.' },
  { part: 'Release lever', cost: 26000, work: 'Link the strike to the bell hammer.' },
] as const;
export const CLOCK_FLAG = 'clock_repair';
export const clockLevel = (st: State) => Math.min(CLOCK.length, Math.max(0, Math.floor(st.flag(CLOCK_FLAG))));
/** The Titan's heart powers the finished movement, whichever order the player took. */
export const clockPowered = (st: Pick<State, 'flag'>) => !!st.flag('shift_bell') && st.flag(CLOCK_FLAG) >= CLOCK.length;

/** A quote is for one specific step. A stale button can never buy the following step. */
export function repairClock(st: State, quoted: number) {
  const level = clockLevel(st), next = CLOCK[level];
  if (!next || level !== quoted || st.d.scrip < next.cost) return false;
  st.addScrip(-next.cost);
  st.setFlag(CLOCK_FLAG, level + 1);
  st.save();
  return true;
}
