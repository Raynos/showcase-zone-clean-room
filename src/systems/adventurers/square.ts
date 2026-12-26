import { clamp, smooth } from '../../core/util';
import { CLOCK, clockLevel } from '../../data/economy';
import { COURSE_PARS, MEDALS, medalOf } from '../../data/overtime';
import type { HumanPose } from '../../entities/humanoid/types';
import type { State } from '../state';
import type { Adv } from '../adventurers';

export interface Spot {
  x: number; z: number; yaw: number; act: 'idle' | 'sit' | 'talk' | 'shop';
  label: string; covered?: boolean; seat?: number;
}
function facing(x: number, z: number, tx: number, tz: number, act: Spot['act'], label: string, covered = false): Spot {
  return { x, z, yaw: Math.atan2(tx - x, tz - z), act, label, covered };
}

// Inside the walkers' circuit, clear of the porter, the south-side delivery
// and the line from the arrival mark to Odell. Room to turn and point east.
const pip = facing(-18.6, -6.75, -16.2, -5.1, 'talk', 'practising directions by the Mainspring');
const hollis = facing(-16.2, -5.1, -18.6, -6.75, 'talk', 'checking the route out of town');
const board = facing(-12.9, -10.4, -9.6, -13.4, 'shop', 'reading the contract board');
const wall = facing(-13, 10.3, -9.6, 13.4, 'idle', 'studying the trophy wall');
const dial = facing(-26, 5.95, -22, 0, 'idle', 'timing the Mainspring');
// Stop clear of the bench collider, then settle back to the same
// depth as Bram on the matching bench opposite.
const bench = { ...facing(-29.2, -11.5, -22, 0, 'sit', 'resting on the plaza bench'), seat: .23 };
const steel = facing(-47.3, -5.35, -49.2, -7.95, 'shop', 'comparing blades at the armoury', true);
const gears = facing(-48.7, 5.25, -46.9, 8.15, 'shop', 'studying the tinker’s bench', true);
const clock = facing(-65.6, 2.9, -72.5, 0, 'idle', 'watching the clock over the arch');
const rain = facing(-61.7, -4.2, -61.7, 1, 'idle', 'under the hall porch', true);

export const TOWN_SPOTS = [pip, hollis, board, wall, dial, bench, steel, gears, clock, rain];

// The same pair set off separately after the lesson. These are starting
// itineraries, not appointments. A drop, summons or storm can interrupt them.
export function apprentice(id: string, stop: number, st: State) {
  if (id === 'pip') {
    if (stop === -1) return { ...board, dur: 38, journey: 'back to read the small print', label: 'checking for a clause about bite marks' };
    if (stop === 0) return { ...pip, dur: 27 };
    if (stop === 1) return { ...board, dur: 20, journey: 'off to the contract board', label: 'weighing small print against smaller mites' };
    if (stop === 2) return { ...steel, dur: 24, journey: 'off to the armoury for a second opinion', label: 'measuring a sword in Pips. One and a half.' };
  }
  if (id === 'hollis') {
    if (stop === -1) return { ...bench, dur: 44, journey: 'off to the bench with two sore left feet', label: 'swapping boots. Still two lefts.' };
    if (stop === 0) return { ...hollis, dur: 34 };
    if (stop === 1) return { ...wall, dur: 29, journey: 'taking the long way to the trophy wall', label: courseNews(st)?.label ?? 'looking for a medal for walking here' };
  }
  return null;
}

export interface News { label: string; gesture: 'wave' | 'cheer' | 'nod' }

// No inference from level, money, the active quest or the presence of a
// machine. A restored world can have a complete strike without its heart.
export function townNews(st: State): News | null {
  if (st.flag('shift_bell')) return { label: 'counting the strokes of the bell you brought back', gesture: 'nod' };
  const chapter = st.flag('shift_chapter');
  if (chapter === 13) return { label: 'counting to 412. You got the last one home.', gesture: 'cheer' };
  if (chapter >= 10) return { label: 'trying out a first hello for the line you fixed', gesture: 'wave' };
  if (chapter >= 8) return { label: 'saving a place in the queue for the relief crew', gesture: 'nod' };
  if (chapter === 7 && st.flag('shift_bypass')) return { label: 'listening for a hiss from the jack you saved', gesture: 'nod' };
  if (chapter >= 6) return { label: 'counting off the four lights you lit in the storm', gesture: 'nod' };
  if (chapter === 5) return { label: 'following your example and looking up for once', gesture: 'nod' };
  if (chapter === 4 && st.flag('shift_hob')) return { label: 'measuring a Hob-sized gap under the forks', gesture: 'nod' };
  if (st.flag('gate_g12')) return { label: 'practising a salute for the one who opened the south gate', gesture: 'wave' };
  if (chapter === 2) return { label: 'recounting the cases. Still one short.', gesture: 'nod' };
  if (chapter === 1) return { label: 'practising your footwork from the mite chase', gesture: 'wave' };
  return null;
}

export function repairNews(st: State): News | null {
  const part = CLOCK[clockLevel(st) - 1];
  return part ? { label: 'admiring your work on the ' + part.part.toLowerCase(), gesture: 'nod' } : null;
}

export function courseNews(st: State, id?: string): News | null {
  let best = 0, label = '';
  for (const c of COURSE_PARS) {
    if (id && c.id !== id) continue;
    const score = st.d.pbs[c.score ? 'hover_score' : c.id];
    if (!(score > 0)) continue;
    const tier = medalOf(c, score);
    if (tier <= best) continue;
    best = tier;
    label = 'rehearsing a run to beat your ' + c.name + ' ' + MEDALS[tier].toLowerCase();
  }
  return best ? { label, gesture: best === 3 ? 'cheer' : 'wave' } : null;
}

// Short, inspect-only asides. A visitor on their own never claims to be
// chatting with somebody who is still on the road.
export function errand(s: Spot, a: Adv, st: State): string {
  if (s === wall) return courseNews(st)?.label ?? s.label;
  if (s === clock) return (st.flag('shift_bell') ? townNews(st) : repairNews(st))?.label ?? s.label;
  if (s === board) return a.def.voice === 'trade' ? 'checking whether “per head” includes the spare heads' : 'looking for a bounty with a short walk home';
  if (s === bench && a.def.id === 'hollis') return 'swapping boots. Still two lefts.';
  if (s === dial) return 'waiting for the little gear to lap the big one';
  if (s === gears) return 'trying to spot the part that goes ping';
  if (s === steel) return a.kind === 'spear' ? 'sizing up the door for a longer lance' : 'checking the edge by its reflection';
  return s.label;
}

export function paired(a: Adv): Adv | null {
  const b = a.partner;
  return a.act === 'talk' && b?.act === 'talk' && b.partner === a ? b : null;
}

const east = { x: 7, z: 0 }, tower = { x: -72.5, z: 0 };
function lesson(a: Adv, b: Adv, st: State) {
  const t = Math.min(a.t, b.t) % 26;
  // A route described, demonstrated, then quietly reconsidered. Both turn
  // to the same landmark, a half-beat apart. Hollis checks the offending boot.
  const lead = a.x < b.x;
  const bell = !!st.flag('shift_bell');
  const relief = !bell && st.flag('shift_chapter') >= 8;
  const boots = a.def.id === 'hollis' || b.def.id === 'hollis';
  const pointOut = t >= (lead ? 4.1 : 4.85) && t < (lead ? 8 : 8.75);
  const check = (boots || bell || relief) && t > 12 && t < 15.5;
  return { t, lead, pointOut, check, bell, relief };
}

export function conversation(a: Adv, b: Adv, p: HumanPose, st: State) {
  const { t, lead, pointOut, check, bell, relief } = lesson(a, b, st);
  if (pointOut) {
    if (lead && t >= 4.8 && t < 7.4) { p.action = 'point'; p.actionT = (t - 4.8) / 2.6; }
    p.lookPitch = bell ? .42 : .14;
    return;
  }
  if (check) {
    if (bell || relief) {
      // The same two recruits now rehearse the all-clear. Once the
      // strike is back they try to match the time with their heads.
      if (relief && !lead) { p.action = 'wave'; p.actionT = clamp((t - 12.4) / 2.2, 0, 1); }
      else {
        p.action = 'talk'; p.talkK = p.speak = 0;
        p.nod = clamp((t - (lead ? 12.2 : 12.6)) / 1.8, 0, 1);
      }
      return;
    }
    if (a.def.id === 'hollis' && t > 12.4 && t < 15.1) {
      p.action = 'pickup'; p.actionT = (t - 12.4) / 2.7;
    }
    p.lookPitch = -.55 * smooth(12, 12.5, t) * smooth(15.5, 15, t);
    return;
  }
  const start = t < 4.85 ? 0 : t < 12 ? 8.8 : t < 19.7 ? 15.6 : 19.7;
  const u = (t - start) / (start === 0 ? 3.7 : start === 8.8 ? 3 : start === 15.6 ? 3.8 : 4.2);
  const speaking = lead === (start === 0 || start === 15.6);
  const k = speaking ? smooth(0, .16, u) * smooth(1, .76, u) : 0;
  p.action = 'talk'; p.actionT = clamp(u, 0, 1);
  p.gesture = a.def.voice === 'vet' || a.def.voice === 'grind' ? 1 : lead ? 0 : 2;
  p.talkK = k; p.speak = k * (.43 + .3 * Math.sin(t * 14) + .21 * Math.sin(t * 21));
  p.nod = speaking ? 0 : clamp((u - .64) * 4, 0, 1);
  p.focusDistance = Math.hypot(a.x - b.x, a.z - b.z);
  p.lookPitch = ((b.def.look.height ?? 1) - (a.def.look.height ?? 1)) * .55;
}

export function faceLesson(a: Adv, b: Adv, st: State) {
  const { lead, pointOut, check, bell, relief } = lesson(a, b, st);
  const at = pointOut ? (bell ? tower : east) : b;
  if (bell) {
    a.doing = pointOut ? 'listening for the clock over the arch' : check ?
      (lead ? 'keeping time with the hammer' : 'keeping time. Half a beat late.') :
      'counting strokes with ' + b.first;
  } else if (relief) {
    a.doing = pointOut ? 'watching the road for the relief crew' :
      check ? (lead ? 'checking the all-clear' : 'giving the all-clear') :
      'practising hand signals with ' + b.first;
  } else a.doing = pointOut ? (lead ? 'pointing out the east gate' : 'committing east to memory')
    : check ? (a.def.id === 'hollis' ? 'checking the left boot. Now the other left boot.' : 'waiting for Hollis to find a right boot')
    : lead ? 'explaining the first turn to ' + b.first
    : 'going over the route with ' + b.first;
  return Math.atan2(at.x - a.x, at.z - a.z);
}
