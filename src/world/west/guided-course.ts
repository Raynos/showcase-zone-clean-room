import { fmtTime } from '../../core/util';
import type { Game } from '../../game';
import { playDt } from '../../systems/playclock';
import { Course } from '../../systems/world';

/** Replace the guide overlay for a timed route without changing the pin or tracked quest. */
export class GuidedCourse extends Course {
  private waypoint: HTMLElement | null = null;
  cue = '';
  constructor(private world: Game, id: string, name: string, private count: number) {
    super(world, id, name, count);
  }
  override start() {
    if (this.running) return;
    super.start();
    if (!this.running) return;
    this.cue = '';
    this.waypoint = this.world.hud.hud.querySelector<HTMLElement>('.gmark:not([hidden])');
    if (this.waypoint) this.waypoint.hidden = true;
  }
  private restore() {
    if (this.waypoint) this.waypoint.hidden = false;
    this.waypoint = null;
  }
  override cancel(silent = false) { this.restore(); super.cancel(silent); }
  override finish() { this.restore(); return super.finish(); }
  override update(dt: number) {
    if (!this.running) return;
    this.time += playDt(this.world, dt);
    this.world.hud.setTimer(this.cue || this.name, fmtTime(this.time), `${this.progress}/${this.count}`, undefined, this);
  }
}
