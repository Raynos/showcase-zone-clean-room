import { ARRIVAL, arrivalPitch } from '../world/layout';

/** Last Shift. Positions are metres from an actor's feet (or a mark on the set).
 * A cut is instantaneous. Within it, track the mark with an eased dolly. The
 * portrait operator can stand farther back, cross towards the action axis and
 * tilt independently. All timings, including caption out points, are seconds. */
export type Point = [number, number, number];
export type Mark = 'square' | 'clock' | 'face' | 'rook' | 'parcel' | 'carrier' | 'hob' | 'span'
  | 'line' | 'jack' | 'warden' | 'log' | 'brask' | 'reliable' | 'foreman' | 'board'
  | 'titan' | 'core' | 'hand' | 'party' | 'bell' | 'clerk' | 'odell';
export interface Cut {
  at: number;
  mark: Mark;
  from: Point;
  to: Point;
  look: Point;
  end: Point;
  fov: number;
  upright: [distance: number, fov: number, side?: number, tilt?: number];
}
export type Line = [start: number, end: number, speaker: string, text: string];
type Cue = [time: number, sound: import('../core/audio/sfx').SfxName, volume: number, shake?: number];
export interface Reel { duration: number; cuts: Cut[]; lines: Line[]; cues: Cue[] }
const shot = (at: number, mark: Mark, from: Point, to: Point, look: Point, fov: number,
  upright: Cut['upright'], end: Point = look): Cut => ({ at, mark, from, to, look, end, fov, upright });

// Same timing as the tower insert. Hob finishes the shift himself if the
// clockwork is still waiting for a repair.
export const HAND_BELL = shot(10.15, 'bell', [-1.26, 1.19, 2.5], [-.85, 1.46, 2.4],
  [-.18, 1.25, 0], 42, [1.18, 54], [-.14, 1.41, 0]);

// Portrait follows the load to the crane. A wide view can hold the bell
// and the face of the quarry together. End on the player's follow lens.
const AIR_MAIL = shot(0, 'square', [5, 19.6, 32], [1, 18.4, 22], [-30, 37, -12], 59, [1, 72], [-25, 31, -16]);
function followEye(portrait: boolean): Point {
  const yaw = ARRIVAL.yaw + Math.PI, pitch = arrivalPitch(portrait);
  const d = (portrait ? 5.9 : 5.6) * (1 - .14 * Math.max(0, -pitch / .6));
  return [d * Math.sin(yaw) * Math.cos(pitch), (portrait ? 1.9 : 1.45) + d * Math.sin(pitch),
    d * Math.cos(yaw) * Math.cos(pitch)];
}
const FOLLOW = shot(10.4, 'rook', [4.93, 2.33, .23], followEye(false), [-3, 1.6, -.87], 52, [1, 64], [0, 1.45, 0]);
const MAIL_TALL = shot(0, 'square', [5, 19.6, 32], [1.5, 18, 24], [-29, 35, -12], 61, [1, 72], [-5, 31, -18]);
// A parked camera must see both ends of the flight. The moving camera's
// midpoint leaves the incoming parcel off the left of a narrow screen.
const MAIL_STILL = shot(0, 'square', [-7.5, 21.54, 36], [-7.5, 21.54, 36], [-1.5, 30.94, -9], 60, [1, 72]);
const FOLLOW_TALL = shot(10.4, 'rook', [5.18, 2.49, .57], followEye(true), [-3, 1.88, -1.07], 52, [1, 64], [0, 1.9, 0]);
export function frameShot(cut: Cut, aspect: number, still: boolean) {
  if (cut === AIR_MAIL) return still ? MAIL_STILL : aspect < 1.1 ? MAIL_TALL : AIR_MAIL;
  return cut === FOLLOW ? arrivalHandoff(aspect < 1) : cut;
}
export function arrivalHandoff(upright: boolean) { return upright ? FOLLOW_TALL : FOLLOW; }

export const SCRIPT = {
  arrival: {
    duration: 12,
    cuts: [
      AIR_MAIL,
      shot(4, 'rook', [-2.26, 1.82, .98], [-1.84, 1.69, .66], [0, 1.41, -.16], 35, [1.05, 48, .01, -.095], [0, 1.55, -.108]),
      shot(7.55, 'odell', [1.7, 1.59, 1.03], [2.11, 1.48, 1.32], [.048, 1.49, -.06], 35, [1.15, 49, -.07, -.055], [.035, 1.43, -.07]),
      FOLLOW,
    ],
    lines: [
      [.55, 3.75, 'Odell', 'Last freight in. Any word from the company?'],
      [4.3, 7.5, 'Rook', 'Just me. My papers say “Relief”.'],
      [8, 11.5, 'Odell', 'Two spare hands. I’ll take them.'],
    ],
    cues: [[.2, 'freighter_horn', .38], [4.35, 'amb_creak', .45], [8.15, 'amb_cart', .6]],
  },
  theft: {
    duration: 8,
    cuts: [
      shot(0, 'parcel', [.57, .37, 1.78], [.14, .2, 1.55], [0, 0, 0], 39, [1.57, 51]),
      shot(1.85, 'carrier', [1.94, .67, 2.8], [1.03, 1.08, 2.97], [.4, .43, 0], 48, [1.27, 58], [.1, .77, 0]),
      shot(4.7, 'carrier', [-1.98, .74, 2.56], [-4.53, 1.3, 1.51], [.32, .73, 0], 47, [1.07, 57, -.18], [1.12, .88, 0]),
    ],
    lines: [[.3, 2.6, 'Tally', 'Four hundred and twelve.'], [3.6, 6.4, 'Tally', 'Four hundred and eleven.']],
    cues: [[.78, 'mite_chitter', .7], [2.62, 'crate_bump', .72, .1], [3.5, 'rv_mite_alert', .5], [5.8, 'amb_rivets', .34]],
  },
  crack: {
    duration: 7,
    cuts: [
      shot(0, 'square', [5, 1.2, 10], [4, 2.5, 8], [0, 1, 0], 51, [1.12, 66], [-14, 12, -26]),
      shot(2, 'face', [28, -9, 64], [23, -5, 47], [0, 3, 0], 39, [1.12, 51], [0, -2, 0]),
    ],
    lines: [[2.55, 5.95, 'Odell', 'Get the children out of the north street.']],
    cues: [[.2, 'crate_bump', .75, .38], [1.96, 'crate_break', .88, .38], [2.35, 'thunder', .53, .48], [4.1, 'amb_creak', .44]],
  },
  span: {
    duration: 9,
    cuts: [
      shot(0, 'span', [-4.4, 3.48, 7.7], [-2.7, 2.55, 7.25], [.2, 2.54, 0], 49, [1.56, 60, -.4]),
      shot(1.18, 'span', [4.23, 2.31, 2.6], [3.66, 2.22, 2.42], [3.19, 2.12, 1.04], 38, [1.29, 51], [3.32, 2.12, 1.34]),
      shot(2.57, 'hob', [2.13, .54, 3.45], [1.05, 1.1, 2.68], [.35, .94, 0], 48, [1.26, 55], [0, 1.13, 0]),
      shot(4.52, 'span', [4.65, 1, 5.7], [3.5, 1.75, 5.8], [0, 1.48, 0], 47, [1.52, 60, .26]),
      shot(6.27, 'hob', [1.08, 1.31, 2.35], [.54, 1.48, 1.97], [.06, 1.28, 0], 40, [1.2, 51]),
    ],
    lines: [[.5, 2.8, 'Hob', 'That pin’s walking out.'], [5.2, 8.55, 'Hob', 'I’m all right! Pass me that wedge.']],
    cues: [[.2, 'amb_creak', .9], [1.3, 'amb_clank', .7], [2.76, 'crate_break', .9, .32], [3.48, 'crate_land', .84, .5], [5.1, 'amb_dockhorn', .38]],
  },
  storm: {
    duration: 14,
    cuts: [
      shot(0, 'jack', [1.5, .6, 3.6], [.4, 1.45, 3.3], [0, 1.45, 0], 44, [1.15, 60]),
      shot(3, 'line', [-2.65, 2.65, 6.3], [-1.2, 1.58, 5.36], [-.8, 1.17, 0], 49, [1.24, 58, -.28], [0, 1.4, 0]),
      shot(7.15, 'line', [5.4, 3.3, 5.85], [4.6, 2.21, 6.73], [0, 1.28, 0], 46, [1.24, 56, .36], [0, 1.69, 0]),
      shot(11, 'jack', [1.01, .46, 2.25], [.52, .41, 1.93], [0, .47, 0], 43, [1.13, 52, 0, -.14]),
    ],
    lines: [[.4, 3, 'Ines', 'Fourth light. Cut the current.'], [5, 8, 'Rook', 'They’ve all stopped fighting.'], [10, 13.65, 'Ines', 'No. Look at their feet.']],
    cues: [[.18, 'thunder', .8, .29], [2.75, 'amb_zap', .72], [4, 'amb_hammer', .7], [6.35, 'amb_creak', .8, .23], [9.4, 'thunder', .5], [11.6, 'amb_steam', .65]],
  },
  warden: {
    duration: 7,
    cuts: [
      shot(0, 'warden', [-5, .6, 9], [-2, .95, 6], [0, 1.38, 0], 43, [1.2, 59], [0, 1.5, 0]),
      shot(2.65, 'warden', [2, 2, 5.1], [1.25, 2.3, 4.65], [.39, 2.77, 0], 41, [1.4, 56], [.6, 2.49, 0]),
      shot(4.8, 'warden', [-.3, 1.5, 6], [-1.4, 1.3, 9], [0, 1.75, 0], 47, [1.3, 59]),
    ],
    lines: [[.7, 3.9, 'Ines', 'One last examiner. Mind the shield.']],
    cues: [[.25, 'amb_rivets', .67], [2.6, 'rv_warden_alert', .62], [4.86, 'warden_bash', .66, .24]],
  },
  order: {
    duration: 12,
    cuts: [
      shot(0, 'log', [-.49, .22, 1.56], [.08, .1, 1.33], [0, .11, 0], 39, [1.94, 55], [0, -.08, 0]),
      shot(4.2, 'brask', [-.78, 1.64, 2.2], [-.38, 1.68, 1.48], [.1, 1.51, 0], 37, [1.05, 47], [.05, 1.58, 0]),
      shot(8.4, 'log', [.38, -.18, 1.82], [.05, -.08, 1.58], [0, -.04, 0], 42, [1.74, 52]),
    ],
    lines: [[.3, 3.95, 'Brask', '“Hold until relieved.” I gave that order.'], [4.35, 8.25, 'Brask', 'I signed the all-clear. I never sent relief.'], [8.6, 11.7, 'Rook', 'That’s what the word on my papers means.']],
    cues: [[.2, 'card_open', .52], [3.85, 'amb_clank', .43], [8.58, 'card_fit', .56]],
  },
  reliable: {
    duration: 14,
    cuts: [
      shot(0, 'reliable', [3.72, 1.2, 6.5], [1.84, 1.48, 5.63], [-.93, 1.52, .49], 49, [1.46, 59, .13]),
      shot(3.7, 'brask', [1.47, 1.41, 1.82], [1.41, 1.55, 1.33], [.22, 1.44, -.06], 39, [1.16, 48], [.15, 1.52, -.05]),
      shot(8.14, 'reliable', [-1.5, 1.68, 4.6], [-1, 1.5, 4.15], [0, 2.39, 0], 44, [1.2, 56], [0, 2.16, .14]),
      shot(11.12, 'reliable', [-3.29, 1.4, 6.8], [-3.1, 1.5, 7.2], [-1, 1.06, .35], 46, [1.28, 61]),
    ],
    lines: [[.4, 3.4, 'Brask', 'Reliable. Report from the surface.'], [3.95, 7.55, 'Brask', 'Every last one of them got out.'], [9.6, 12.9, 'Brask', 'You can put it down now.']],
    cues: [[.25, 'amb_rivets', .5], [7.9, 'rv_riveter_idle', .58], [9.65, 'amb_steam', .66], [11.17, 'crate_bump', .54, .13]],
  },
  rollcall: {
    duration: 9,
    cuts: [
      shot(0, 'foreman', [-3.81, .91, 5.89], [-1.56, 1.51, 5.61], [0, 2, 0], 48, [1.24, 62]),
      shot(3.15, 'board', [.55, .1, 1.88], [.12, .2, 1.48], [0, 0, 0], 38, [1.83, 54]),
      shot(6.3, 'brask', [-1.48, 1.69, 2.79], [-.93, 1.6, 1.83], [-.49, 1.48, -.11], 39, [1.83, 56], [-.39, 1.54, -.05]),
    ],
    lines: [[.6, 3.1, 'Hob', 'That’s the muster whistle.'], [3.35, 6.15, 'Ines', 'One tag still below.'], [6.4, 8.8, 'Brask', 'That one’s mine.']],
    cues: [[.2, 'rv_foreman_alert', .87], [2.8, 'amb_clank', .68], [4.25, 'card_fit', .6], [6.55, 'amb_rivets', .47]],
  },
  titan: {
    duration: 12,
    cuts: [
      shot(0, 'titan', [3, 1.4, 43], [4, 2.2, 34], [0, 7.9, 0], 45, [1, 60], [0, 8.5, 0]),
      shot(3.5, 'hand', [4.9, -3.25, 9.1], [2.27, -2.36, 7.8], [0, .16, 0], 41, [1.16, 54, -.18]),
      shot(6.6, 'titan', [-15, 4.4, 23], [-9.7, 7.3, 22], [0, 9, 0], 48, [1.23, 57], [0, 13.1, 0]),
      shot(9.45, 'core', [1.5, -1.7, 16], [.3, .2, 12], [0, 0, 0], 46, [1.2, 59]),
    ],
    lines: [[.65, 3.35, 'Hob', 'How long has it stood there?'], [4.1, 7, 'Brask', 'A year. To the day.'], [8.35, 11.65, 'Rook', 'Jacks first. Nobody moves alone.']],
    cues: [[.1, 'amb_creak', .6], [4.7, 'amb_steam', .48], [7.6, 'amb_hammer', .5]],
  },
  release: {
    duration: 20,
    cuts: [
      shot(0, 'hand', [5.4, .12, 10.1], [3.7, 1.14, 8.9], [0, .54, 0], 42, [1.18, 54]),
      shot(3, 'core', [4, -1, 15], [1, -.5, 13], [0, 0, 0], 42, [1.18, 57]),
      shot(6.9, 'titan', [13, 10, 23], [10, 6.7, 24], [0, 6.23, 0], 46, [1.29, 56], [0, 4.32, 0]),
      shot(11.1, 'titan', [-12, 2, 21], [-7, 1.1, 18], [0, 3, 0], 45, [1.24, 60], [0, 6, 0]),
      // The arena removes the chassis at 13 1/3 s. Follow the weight up to
      // the seated jack before the impact, then reveal the surviving span.
      shot(13.18, 'titan', [3.9, 11.8, 5.3], [5.45, 14.05, 3.4], [8.3, 15.55, -4.8], 42, [1.28, 55], [8.3, 16.4, -4.8]),
      shot(15.83, 'titan', [-3.75, 4.8, 31], [1.7, 3.9, 37], [0, 10, -4], 49, [1.1, 60], [0, 13.7, -4]),
    ],
    lines: [[.45, 2.85, 'Hob', 'Last wedge is in!'], [3.3, 6.35, 'Brask', 'Crew clear. All hands clear.'], [7.35, 10.8, 'Rook', 'You’re relieved.'], [15.85, 19.2, 'Ines', 'The north face is holding.']],
    cues: [[.24, 'amb_hammer', .68], [4, 'amb_steam', .62], [12.5, 'amb_creak', .46], [16.6, 'amb_clank', .4]],
  },
  return: {
    duration: 25,
    cuts: [
      shot(0, 'carrier', [-3.33, .64, 1.21], [-2.6, .83, 1.84], [-.2, .73, 0], 46, [1.18, 58]),
      shot(4.15, 'parcel', [.57, .37, 1.78], [.14, .2, 1.55], [0, 0, 0], 39, [1.57, 51]),
      shot(6.8, 'carrier', [-1.32, .75, 3.51], [-.98, .89, 3.24], [-.56, .81, 0], 44, [1.26, 56], [-.66, .88, 0]),
      shot(7.93, 'clerk', [.89, 1.32, 2.24], [.47, 1.46, 1.85], [.09, 1.31, 0], 38, [1.14, 49]),
      shot(10.15, 'clock', [18, 15, 5], [13, 19, 2], [0, 17, 0], 42, [1.12, 58], [0, 21, 0]),
      shot(14.2, 'party', [-2.14, 1.32, 4.82], [-1.37, 1.44, 4.36], [.34, 1, 0], 47, [1.39, 61]),
      shot(16.04, 'hob', [-1.52, 1.36, 2.37], [-.79, 1.42, 2], [-.13, 1.25, 0], 41, [1.25, 52]),
      shot(19.1, 'square', [6, 5, 9], [9, 21, 14], [-2, 1.24, 0], 51, [1.15, 64], [-10, 6, -4]),
    ],
    lines: [[.75, 3.65, 'Tally', 'Four hundred and eleven…'], [5, 7.65, 'Tally', 'Four hundred and twelve.'], [8, 10.05, 'Tally', 'Books closed.'], [11.3, 14.1, 'Odell', 'End of shift.'], [16.1, 19, 'Hob', 'Rook! You owe me a dance.']],
    cues: [[.43, 'mite_chitter', .58], [5.6, 'crate_bump', .65, .1], [7.34, 'rv_mite_idle', .44], [10.16, 'shift_call', .6], [11.08, 'clock_strike', .88]],
  },
} satisfies Record<string, Reel>;
export type SceneId = keyof typeof SCRIPT;
export const SCENE_IDS = Object.keys(SCRIPT) as SceneId[];
