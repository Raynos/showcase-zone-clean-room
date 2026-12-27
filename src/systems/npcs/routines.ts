import { clamp01, dampAngle, lerp, smooth, TAU } from '../../core/util';
import type { HumanAction } from '../../entities/humanoid/types';
import type { CrateDrop } from '../../world/vista/traffic';
import type { Game } from '../../game';
import type { Living } from '../living';
import type { Npc } from '../npcs';

type Job = 'step' | 'basin' | 'freight' | 'bread' | 'salvage' | 'lamps' | 'clock' | 'fruit' | 'parts' | 'dispatch' | 'wire';
type Point = [x: number, z: number];
interface Run { from: Point; to: Point; speed: number; start: number }
interface Post {
  kind: Job; seconds: number; run?: Run; at?: [x: number, z: number, yaw: number];
  /** A second worker can take cues from the first worker's clock. */
  tend?: (job: Work, n: Npc, dt: number) => void;
}

// The four runs are short, straight lanes on the paving. Stand *beside* the goods
// at each end so turning round never takes the carrier through the parcel.
const posts: Record<string, Post> = {
  folk1: { kind: 'step', seconds: 8.4 },
  folk15: { kind: 'basin', seconds: 10.3 },
  folk10: { kind: 'clock', seconds: 9.6, at: [-68.05, -4.2, -Math.PI / 2] },
  folk11: { kind: 'fruit', seconds: 6.7 },
  folk12: { kind: 'parts', seconds: 8.5 },
  folk14: { kind: 'dispatch', seconds: 7.1, at: [-63.7, -3.66, Math.PI] },
  folk5: { kind: 'freight', seconds: 3.5, run: { from: [-34.6, -5.6], to: [-22.6, -12.9], speed: 1.38, start: .18 } },
  folk18: { kind: 'bread', seconds: 3.1, run: { from: [-33.2, -33.85], to: [-33.2, -24.7], speed: 1.48, start: .29 } },
  folk20: { kind: 'salvage', seconds: 2.9, run: { from: [-40.8, 3.65], to: [-52.6, 3.65], speed: 1.78, start: .69 } },
  folk19: { kind: 'lamps', seconds: 4.6, run: { from: [-41.5, -3.98], to: [-54.6, -3.98], speed: 1.52, start: .09 } },
};

export interface Motion {
  action: HumanAction; t: number; yaw: number; speed: number; side: number; pitch: number; lean: number;
}

export class Work implements Motion {
  action: HumanAction = null;
  t = 0; speed = 0; side = 0; pitch = 0; lean = 0;
  elapsed = 0; completed = 0; progress = 0; lift = 0;
  private breakTime = -1;
  closing = false;
  readonly travel: number;
  readonly period: number;
  readonly kind: Job;
  readonly yawAlong: number;
  yaw: number;
  constructor(readonly post: Post, n: Npc) {
    const { kind, run, at, seconds } = post;
    this.kind = kind;
    if (at) [n.x, n.z, n.baseYaw] = at;
    this.yaw = n.baseYaw;
    this.yawAlong = run ? Math.atan2(run.to[0] - run.from[0], run.to[1] - run.from[1]) : n.baseYaw;
    this.travel = run ? Math.hypot(run.to[0] - run.from[0], run.to[1] - run.from[1]) / run.speed : 0;
    this.period = run ? (seconds + this.travel) * 2 : seconds;
    this.elapsed = (run?.start ?? ((n.tick * .175 + n.seed) % 1)) * this.period;
    this.update(n, 0);
    n.yaw = this.yaw;
  }

  // The parcel stays put when a speaker is interrupted. Its timer, the job
  // and foot travel all use the same local clock, including at proxy distance.
  update(n: Npc, dt: number) {
    if (this.post.tend) return this.post.tend(this, n, dt);
    const { seconds, run } = this.post;
    if (this.breakTime >= 0 && run) {
      // After every third load Lotte takes a break at the inn. At dusk
      // finish the current delivery, walk to the door and stay inside.
      const t = this.breakTime, out = t < 9;
      const travel = Math.min(6.6, out ? t : 15.6 - t);
      n.x = lerp(run.to[0], -61.75, clamp01(travel / 5.5));
      n.z = lerp(run.to[1], 5.42, clamp01((travel - 5.5) / 1.1));
      this.yaw = (travel < 5.4 ? -Math.PI / 2 : 0) + (out ? 0 : Math.PI);
      this.speed = travel < 6.6 ? 1.65 : 0;
      this.action = t > 6.6 && t < 8.9 ? 'interact' : null;
      this.t = clamp01((t - 6.6) / 2.3); this.pitch = 0;
      if (this.closing && t >= 7.5 && out) { n.wantHidden = true; return; }
      this.breakTime = t >= 15.6 ? -1 : Math.min(15.6, t + dt);
      return;
    }
    const before = this.elapsed;
    this.elapsed = (before + dt) % this.period;
    const t = this.elapsed;
    this.action = null; this.t = 0; this.speed = 0; this.pitch = -.18;
    if (run) {
      const half = seconds + this.travel, back = t >= half, local = back ? t - half : t;
      const stop = local < seconds, u = clamp01(local / seconds);
      const along = clamp01((local - seconds) / this.travel);
      const s = back ? 1 - along : along;
      n.x = lerp(run.from[0], run.to[0], s); n.z = lerp(run.from[1], run.to[1], s);
      const lamp = this.kind === 'lamps';
      const face = lamp ? Math.PI : this.yawAlong + (back ? 0 : Math.PI);
      const head = this.yawAlong + (back ? Math.PI : 0);
      this.yaw = stop && u < .74 ? face : head;
      this.speed = stop ? 0 : run.speed;
      this.pitch = stop ? lamp ? .45 : -.37 : 0;
      this.t = clamp01((u - .09) / .57);
      this.progress = Number(back) + u;
      const contact = this.t >= .46;
      if (lamp) {
        this.action = stop && u < .72 ? 'interact' : null;
      } else {
        const holding = back ? !contact : contact;
        this.action = stop && this.t > 0 && this.t < 1 ? 'pickup' : holding ? 'carry' : null;
        this.lift = back ? 1 - smooth(.03, .46, this.t) : smooth(.46, .98, this.t);
      }
      if (this.kind === 'salvage' && back && local >= seconds * .74 && local - dt < seconds * .74 &&
        (this.closing || this.completed % 3 === 0)) this.breakTime = 0;
      if (local >= seconds * .36 && local - dt < seconds * .36 && (back || lamp)) this.completed++;
    } else {
      const u = t / seconds;
      if (this.kind === 'step' || this.kind === 'basin') {
        this.action = 'sweep';
        this.t = u < .72 ? (u / .72 * 4) % 1 : 0;
        this.progress = Math.min(4, Math.floor(u / .18)) / 4;
        this.pitch = this.action ? -.12 : 0;
      } else {
        const turns = this.kind === 'clock' ? 4 : this.kind === 'parts' ? 3 : 2;
        const cycle = u * turns / .74;
        this.action = u < .74 ? 'interact' : null;
        // The clerk and fruit seller hold their reach between the two bins.
        this.t = turns === 2 ? smooth(.04, .29, u) * .45 + smooth(.45, .69, u) * .55 : cycle % 1;
        this.progress = Math.min(1, (Math.floor(cycle) + smooth(.3, .54, this.t)) / turns);
        this.yaw = n.baseYaw + (this.kind === 'fruit' || this.kind === 'dispatch' ? lerp(-.52, .6, smooth(.27, .46, u)) : 0);
        if (u >= .74) { this.yaw = n.baseYaw; this.pitch = this.kind === 'clock' ? .52 : 0; }
      }
      if (u >= .74 && before < .74 * seconds) this.completed++;
    }
  }
}

export function makeWork(n: Npc) {
  const post = posts[n.id];
  return post && !n.key ? new Work(post, n) : null;
}

type Part = 'reel' | 'jig' | 'toast' | 'cheer' | 'pennant' | 'confetti';
type Place = [part: Part, x: number, z: number, yaw: number, beat: number];
// Two reels, a facing step, and spectators at the edges. Leave the four
// streets open, particularly Odell's approach and the path to Bram's cart.
const places: Record<string, Place> = {
  folk3: ['reel', -29.7, -6.7, 0, 0],
  folk4: ['reel', -29.7, -6.7, Math.PI, 0],
  folk11: ['reel', -14.5, 7.4, 0, 1],
  folk12: ['reel', -14.5, 7.4, Math.PI, 1],
  folk16: ['jig', -26, 7.6, 0, 0],
  folk20: ['jig', -26, 10.2, Math.PI, 0],
  folk13: ['jig', -11.6, 8.25, -.76, 1],
  folk1: ['toast', -17.6, -9.9, .96, 0],
  folk18: ['toast', -15.8, -8.65, -2.18, 1],
  folk10: ['cheer', -32.5, -4.6, 2.12, 0],
  folk14: ['cheer', -12, 5.4, -.91, 2],
  folk5: ['pennant', -31.8, 5, 1.3, 0],
  folk19: ['pennant', -11.9, -5.2, -2.3, 2],
  folk9: ['confetti', -26.3, -10.5, -.76, 1],
  folk15: ['confetti', -18.3, 10.8, 2.31, 3],
};

export class Guest implements Motion {
  readonly part: Part;
  action: HumanAction = null;
  t = 0; speed = 0; side = 0; pitch = 0; lean = 0; yaw = 0;
  tossed = -1;
  held = 0;
  constructor(readonly place: Place, readonly home: [number, number, number, number]) {
    this.part = place[0];
  }
  // Hold just this couple for a conversation. The rest of the square
  // carries on, and the pair picks up on the step where it left off.
  update(n: Npc, clock: number, dt: number, speaker: Guest | null) {
    if (speaker && (speaker === this || (this.part === 'reel' || this.part === 'jig')
      && speaker.part === this.part && speaker.place[1] === this.place[1])) {
      this.held += dt; this.speed = 0; this.action = null;
      return;
    }
    const time = clock - this.held;
    const [part, x, z, face, offset] = this.place;
    const beat = time * 2 + offset, pulse = Math.sin(beat * Math.PI);
    this.speed = 0; this.side = 0; this.yaw = face; this.pitch = 0; this.lean = 0;
    n.x = x; n.z = z;
    if (part === 'reel') {
      // Exchange sides on four, check on eight, then reverse.
      const a = face + (offset ? -1 : 1) * Math.PI * (1 - Math.cos(beat * TAU / 16));
      n.x += Math.sin(a) * 1.24; n.z += Math.cos(a) * 1.24;
      const rate = Math.sin(beat * TAU / 16) * (offset ? -1 : 1);
      this.yaw = a + Math.PI - rate * .38;
      this.side = Math.sign(rate); this.speed = Math.abs(rate) * 3.06; this.lean = rate * .4;
      this.action = 'wave'; this.t = (beat % 4) / 4;
    } else if (part === 'jig') {
      const a = beat * TAU / 4;
      n.x += .58 * Math.sin(a) * Math.cos(face);
      this.side = -Math.sign(Math.cos(a)); this.speed = Math.abs(Math.cos(a)) * 1.82;
      this.yaw += .33 * Math.sin(a); this.lean = .45 * pulse;
      this.action = 'cheer'; this.t = (beat % 2) / 2;
    } else {
      const cycle = part === 'pennant' ? 6 : 8;
      this.t = (beat % cycle) / cycle;
      this.yaw += .17 * pulse;
      if (part === 'toast') this.action = 'drink';
      else if (part === 'pennant') this.action = 'wave';
      else if (part === 'confetti') {
        // Gather a handful, rise with it and scatter it over the dancers.
        if (this.t < .44) { this.action = 'pickup'; this.t /= .44; }
        else { this.action = 'wave'; this.t = (this.t - .44) / .56; }
      }
      else { this.action = 'cheer'; this.t = (beat % 3) / 3; }
    }
  }
}

export function gather(n: Npc, party: boolean) {
  if (n.key || !places[n.id] || !!n.guest === party) return;
  if (n.id === 'folk13' && !n.job) return;
  if (party) {
    n.guest = new Guest(places[n.id], [n.x, n.y, n.z, n.yaw]);
    n.y = .056;
    n.hidden = n.wantHidden = false; n.homeT = 0;
    n.mode = 'post'; n.partner = null; n.modeT = 0;
  } else if (n.guest) {
    [n.x, n.y, n.z, n.yaw] = n.guest.home;
    n.guest = null; n.mode = n.path ? 'walk' : 'post'; n.modeT = 0;
  }
  n.curSpeed = 0; n.waveT = 0;
}

export function followMotion(n: Npc, m: Motion, dt: number, blocked: boolean) {
  n.yaw = dampAngle(n.yaw, m.yaw, n.guest ? 12 : 6, dt);
  n.curSpeed = blocked ? 0 : m.speed;
  n.gait = (n.gait + n.curSpeed * dt / 1.45) % 1;
}

// The freighter exposes landing positions and ETAs. Estimate release position
// from the order of the cargo along its track, then follow traffic.ts's arc.
export class DropWatch {
  private drop: CrateDrop | null = null;
  private dx = 0; private dz = 0;
  active: CrateDrop | null = null;
  x = 0; y = 0; z = 0; recent = 0;
  constructor(game: Game & { living?: Living }) {
    game.cratefall?.onPass(drops => {
      const first = drops[0], last = drops[drops.length - 1];
      if (!first) return;
      const dx = last.x - first.x, dz = last.z - first.z, k = 40 / Math.max(1, Math.hypot(dx, dz));
      this.dx = dx * k; this.dz = dz * k;
      // The event cargo takes precedence. On ordinary passes only the
      // closest fall stops work, even if three crates come down together.
      const id = game.living?.events?.ev?.id;
      const nearest = drops.reduce((a, b) => Math.hypot(a.x + 22, a.z) < Math.hypot(b.x + 22, b.z) ? a : b);
      this.drop = { ...(drops.find(d => d.id === id) ?? nearest) };
    });
    game.cratefall?.onLand(d => {
      if (d.id !== this.drop?.id) return;
      this.drop = null; this.recent = 24;
    });
  }
  update(dt: number) {
    this.recent = Math.max(0, this.recent - dt);
    const d = this.drop;
    if (!d || (d.eta -= dt) > 5.4 || d.eta <= 0) { this.active = null; return; }
    this.active = d;
    const u = clamp01(1 - d.eta / 5.4);
    this.x = d.x - this.dx * (1 - u) ** 2;
    this.z = d.z - this.dz * (1 - u) ** 2;
    this.y = lerp(155, d.y, u ** 1.7);
  }
}
