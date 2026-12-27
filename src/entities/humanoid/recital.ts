import { damp, lerp, smooth } from '../../core/util';
import { QUEST_BY_ID } from '../../data/quests';
import type { HumanPose } from './types';

// A change of thought, timed in seconds from the start of the dry recording.
// Eyes arrive first. A repeated hand mark means leave the hands alone.
type Focus = readonly [yaw: number, pitch: number];
// Reach opens Ines’s measured gap, moves Tally along the count or sends Odell’s arm out.
type Hands = readonly [lift: number, reach: number, pressure: number, turnPalm?: number];
type Beat = readonly [at: number, focus: Focus, hands: Hands, brow?: number];
type Line = { duration: number; beats: Beat[] };
const line = (duration: number, ...beats: Beat[]): Line => ({ duration, beats });
const rook: Focus = [0,0], down: Focus = [-.18,-.38], gate: Focus = [.46,.055];
const palm: Focus = [.06,-.61], ledger: Focus = [-.28,-.44], sight: Focus = [-.4,.28];
const rest: Hands = [0,0,0];

// Odell keeps his left forearm in. The right can stop a loader, or fold
// back against his chest when he's no longer sure of the order.
const check: Hands = [.64,.14,.36], stop: Hands = [1,.53,0,1], send: Hands = [.83,1,.15];
const brace: Hands = [.67,0,1], listen: Hands = [.32,.04,.56];
const welcome = QUEST_BY_ID.q_welcome, gatecrasher = QUEST_BY_ID.q_gatecrasher;
const docks = QUEST_BY_ID.q_bigpallet, stock = QUEST_BY_ID.q_411;
const prime = QUEST_BY_ID.q_prime, storm = QUEST_BY_ID.q_storm;
const slag = QUEST_BY_ID.q_slag, vault = QUEST_BY_ID.q_vault;

const odell = new Map<string, Line>([
  // Last load. Count again in the space between "cases" and "Wait".
  [welcome.intro[0], line(5.32, [0,rook,check], [1.34,down,listen], [2.9,[.23,-.26],check],
    [3.75,down,listen,-.6], [4.24,gate,stop,.55], [5.03,gate,check,-.25])],
  [welcome.intro[1], line(6.42, [0,gate,send], [.83,gate,check,-.4], [2.51,rook,check],
    [4.52,gate,send], [5.84,rook,listen])],
  [welcome.intro[2], line(6.22, [0,rook,listen], [1.73,rook,stop,-.36],
    [3.18,rook,check], [4.23,gate,check], [5.2,rook,rest,.24])],
  [gatecrasher.intro[0], line(7.02, [0,rook,check], [1.57,gate,send], [3.42,rook,listen,-.38])],
  [gatecrasher.intro[1], line(4.42, [0,rook,listen], [1.03,rook,stop], [3.55,rook,send,-.5], [4.1,rook,listen])],
  [gatecrasher.outro[0], line(3.92, [0,rook,listen], [1.45,down,brace], [3.13,sight,brace,-.58])],
  [gatecrasher.outro[1], line(6.02, [0,sight,check], [3.72,rook,check,-.6], [5.18,sight,listen])],
  // A collapsed span is a job. Then, after the long silence, "Hob".
  [docks.intro[0], line(4.52, [0,rook,send], [1.65,down,brace,-.55], [3.03,rook,brace,-.3])],
  [docks.intro[1], line(6.82, [0,rook,send], [.86,rook,listen], [1.95,rook,check,-.38],
    [3.15,rook,stop], [4.69,gate,send], [6.02,rook,listen])],
  // The wedge is funny until he thinks about what was carrying the bridge.
  [docks.outro[0], line(5.82, [0,rook,listen,.18], [1.82,down,brace,-.15],
    [3.09,[-.43,.02],brace,-.58], [4.78,rook,check,-.48], [5.47,rook,listen,-.34])],
  [docks.outro[1], line(2.42, [0,[-.43,.02],check], [1.04,rook,brace,-.38], [1.99,rook,listen,-.24])],
]);

// Tally's index comes down on her own palm. She withholds the last tap,
// backs up a place and only then looks up for the payroll joke.
const poised: Hands = [1,.25,0], tap: Hands = [1,.25,1], hover: Hands = [1,1,.26];
const correct: Hands = [1,0,1], folded: Hands = [.45,.05,.75], open: Hands = [.84,.32,0,1];
const tally = new Map<string, Line>([
  [welcome.outro[0], line(3.96, [0,palm,poised], [.76,palm,tap], [1.36,ledger,hover,.44],
    [2.31,palm,hover,-.42], [2.88,palm,poised], [3.21,palm,correct,-.2])],
  [welcome.outro[1], line(4.46, [0,rook,poised,.59], [1.06,gate,folded], [2.88,rook,folded,.38], [4,rook,rest,.18])],
  [stock.intro[0], line(6.08, [0,ledger,folded,-.35], [1.41,palm,folded,-.45],
    [2.49,rook,open,-.48], [4.29,rook,folded,.3], [5.41,rook,rest,-.36])],
  [stock.intro[1], line(4.43, [0,gate,folded], [2.58,rook,poised,-.38], [3.69,rook,folded])],
  [stock.outro[0], line(3.62, [0,rook,folded,.43], [1.21,ledger,folded,-.36], [1.85,[.07,.17],poised], [3,rook,poised,.46])],
  [stock.outro[1], line(5.87, [0,palm,poised], [1.4,palm,correct], [2.1,rook,folded,.33], [4.08,gate,folded], [5.26,rook,rest])],
]);

// Ines fixes a reference with the right hand. Only the other hand moves
// the limit. The gap stays open as she looks beyond the listener.
const near: Focus = [.22,-.29], far: Focus = [-.18,-.29];
const narrow: Hands = [.85,0,.9], span: Hands = [.85,1,.9], level: Hands = [.68,.57,.22];
const offset: Hands = [1,.84,1], wait: Hands = [.27,.49,.32];
const ines = new Map<string, Line>([
  [prime.intro[0], line(4.28, [0,far,narrow], [.65,near,span], [1.74,rook,span,.34], [3.42,rook,wait,-.26])],
  [prime.intro[1], line(5.99, [0,rook,level], [1.41,sight,level], [3.13,near,narrow], [4.56,sight,span,-.27], [5.71,sight,wait])],
  [prime.outro[0], line(5.45, [0,rook,wait,.32], [1.5,far,narrow], [3.27,near,narrow,-.4], [4.53,rook,narrow])],
  [prime.outro[1], line(3.51, [0,near,narrow,-.44], [.93,near,offset], [2.17,sight,offset,-.62], [3.11,sight,wait,-.42])],
  [storm.intro[0], line(6.22, [0,rook,wait,-.35], [1.72,far,level], [3.21,sight,span], [5.29,rook,wait])],
  [storm.intro[1], line(3.58, [0,far,narrow], [1.06,near,span], [2.3,rook,level,-.42])],
  [storm.outro[0], line(5.01, [0,rook,level], [2.21,sight,offset,-.56], [4.38,sight,wait])],
  [storm.outro[1], line(3.91, [0,far,wait], [1.49,near,rest,-.38], [2.82,rook,rest,-.51])],
  [slag.intro[0], line(5.62, [0,far,narrow], [2.69,near,span], [4.51,rook,span,-.55])],
  [slag.intro[1], line(5.04, [0,rook,level], [1.9,near,narrow], [3.36,rook,wait,-.35])],
  [slag.outro[0], line(2.5, [0,near,level], [1.16,far,level], [2,rook,wait,.2])],
  [slag.outro[1], line(4.97, [0,rook,wait,.22], [1.51,down,rest], [2.78,rook,level,-.48], [4.3,rook,wait])],
  [vault.intro[0], line(6.35, [0,rook,wait], [2.58,rook,narrow,-.26], [4.74,rook,wait])],
  [vault.intro[1], line(6.81, [0,rook,wait], [2.41,gate,level], [4.71,rook,level,-.36], [6.08,rook,rest])],
]);

// Text-only handoffs, greetings and side jobs follow the caption fraction.
const bridge = line(1, [0,far,narrow], [.3,near,span], [.64,sight,span,-.36], [.93,sight,wait,-.24]);
const referral = line(1, [0,[-.43,.02],check], [.48,rook,listen,-.24]);
const business = line(1, [0,rook,listen], [.28,rook,check], [.72,rook,listen]);
const engineer = line(1, [0,rook,wait], [.33,rook,level], [.74,rook,wait]);
const clerk = line(1, [0,ledger,folded], [.36,rook,folded,.2], [.76,rook,rest]);
const quiet = line(1, [0,rook,rest]);

export type RecitalPose = HumanPose & { recital?: Recital };

/** One per conversation, never attached to film actors or ambient speakers. */
export function beginRecital(id: string) {
  if (id === 'quest1') return new Recital(odell, business);
  if (id === 'quest_b1') return new Recital(tally, clerk);
  if (id === 'quest2') return new Recital(ines, engineer);
}

class Recital {
  private text = '';
  private shown = 0;
  private line = quiet;
  private previousJaw?: () => number;
  private start?: number;
  get voiced() { return this.start !== undefined; }
  private elapsed = 0;
  private hands = rest;
  private readonly from = [0,0,0,0];
  private moveTime = 0;
  private time = 0;
  yaw = 0; pitch = 0; lift = 0; reach = 0; pressure = 0; turnPalm = 0; brow = 0;
  readonly target = { x: 0, y: 0, z: 0 };

  constructor(private readonly lines: ReadonlyMap<string, Line>, private readonly fallback: Line) {}

  update(dt: number, speech: { text: string; shown: number; jaw?: () => number }, audioTime?: number) {
    const { text, shown, jaw } = speech;
    if (this.text !== text || shown < this.shown || (jaw && this.voiced && jaw !== this.previousJaw)) {
      this.text = text;
      if (!text) this.line = quiet;
      else if (text.startsWith('Hob’s right.') || text.startsWith('That’s one bridge')) this.line = bridge;
      else if (text.startsWith('Ines drew up')) this.line = referral;
      else this.line = this.lines.get(text) ?? this.fallback;
      this.time = this.elapsed = 0;
      this.start = undefined;
    }
    this.previousJaw = jaw;
    this.shown = shown;
    this.elapsed += dt;
    const { duration, beats } = this.line;
    // The caption can finish (even on a tap) well before the recording.
    // The jaw callback is installed at source.start and survives quiet gaps.
    if (jaw) {
      const now = audioTime ?? this.elapsed;
      this.start ??= now;
      this.time = Math.max(this.time, now - this.start);
    } else if (this.voiced || shown >= text.length) {
      this.time = duration;
    } else {
      // Give a late decode room to join without replaying the first gesture.
      const read = duration * shown / text.length;
      const loading = audioTime !== undefined && duration > 1;
      this.time = loading ? lerp(Math.min(.28,read),read,smooth(.7,1.1,this.elapsed)) : read;
    }
    let i = 0;
    while (i+1 < beats.length && beats[i+1][0] <= this.time) i++;
    const [, [yaw,pitch], hands, brow = 0] = beats[i];
    this.yaw = damp(this.yaw,yaw,32,dt);
    this.pitch = damp(this.pitch,pitch,32,dt);
    this.brow = damp(this.brow,brow,9,dt);

    // Start from the pose on screen, even across an interrupted line.
    // Keep a short lead for the eyes and give the wrist time to decelerate.
    if (hands !== this.hands) {
      this.hands = hands;
      this.from[0] = this.lift;
      this.from[1] = this.reach;
      this.from[2] = this.pressure;
      this.from[3] = this.turnPalm;
      this.moveTime = 0;
    }
    this.moveTime += dt;
    const move = smooth(.085,.5,this.moveTime);
    this.lift = lerp(this.from[0],hands[0],move);
    this.reach = lerp(this.from[1],hands[1],move);
    this.pressure = lerp(this.from[2],hands[2],smooth(.11,.32,this.moveTime));
    this.turnPalm = lerp(this.from[3],hands[3] ?? 0,move);
  }
}
