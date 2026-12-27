import { clamp01 } from '../core/util';
import { CLEAT, DRIVE_MARK } from '../data/rescue';
import type { State } from './state';

/** One load, two turns of the line. The rescue cleat takes the strain
 * halfway up. On disk only the last tied knot exists, never a loose rope. */
export const SPAN_HAUL = 'shift_span_haul';
export const POSTS = [
  { x: DRIVE_MARK.x + .68, z: CLEAT.z + .45 },
  CLEAT,
  { x: CLEAT.x - 3.72, z: CLEAT.z },
] as const;
type Feet = { x: number; z: number };
const reach = 1.1;

export class SpanHaul {
  private fromX?: number;
  private pull = 0;
  constructor(private state: State) {}

  get secured() {
    const knots = this.state.flag(SPAN_HAUL);
    return knots >= 2 ? 2 : knots === 1 ? 1 : 0;
  }
  get done() { return this.secured === 2; }
  get held() { return this.fromX !== undefined; }
  get progress() { return (this.secured + this.pull) / 2; }
  get ready() { return this.pull === 1; }
  get goal() { return POSTS[this.secured + (this.held ? 1 : 0)]; }
  distance(p: Feet) { return Math.hypot(p.x - this.goal.x, p.z - this.goal.z); }
  inReach(p: Feet) {
    // Stand on either side of the horns. A straight walk from the
    // yellow key still works without having to step onto the cleat.
    if (!this.held) return this.distance(p) <= 1.9;
    return Math.abs(p.x-this.goal.x) <= reach && Math.abs(p.z-this.goal.z) <= 2.1;
  }

  /** The player walks the free end back along the apron. Backtracking
   * makes slack instead of buying more travel by shuffling in place. */
  walk(p: Feet) {
    if (this.fromX === undefined) return;
    const drawn = (this.fromX - p.x) / (this.fromX - this.goal.x - reach);
    this.pull = Math.max(this.pull, this.inReach(p) ? 1 : clamp01(drawn));
  }

  release() {
    this.fromX = undefined;
    this.pull = 0;
  }

  use(p: Feet) {
    if (this.done || !this.inReach(p)) return;
    if (!this.held) {
      this.fromX = p.x;
      return 'take';
    }
    if (this.pull < 1) return;
    const tied = this.secured + 1;
    this.release();
    this.state.setFlag(SPAN_HAUL, tied);
    this.state.save();
    if (this.done) return 'delivered';
    this.fromX = p.x;
    return 'pinned';
  }
}
