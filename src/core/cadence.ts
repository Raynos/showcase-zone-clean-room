/** Estimate the browser's presentation cadence before the first 3D frame.
 * A game running slowly on its own cannot lower the target. */
const RATES = [60, 50, 48, 45, 40, 30] as const;

export class LoadingCadence {
  private samples = RATES.map(() => 0);
  private previous?: number;
  private fast = 0;

  frame(ms: number) {
    const gap = ms - (this.previous ?? ms);
    this.previous = ms;
    if (gap < 1) return;
    if (gap < 18.5) { this.fast++; return; }
    for (let i = 1; i < RATES.length; i++) {
      if (Math.abs(gap - 1000 / RATES[i]) < .42) {
        this.samples[i]++;
        break;
      }
    }
  }
  rate() {
    if (this.fast >= 2) return 60;
    for (let i = 1; i < RATES.length; i++) {
      if (this.samples[i] >= 8) return RATES[i];
      if (this.samples[i] >= 2) break;
    }
    return 60;
  }
}

/** The controller is only allowed to adjust scene resolution. It does
 * not set a frame limit or remove frames from the performance reports. */
export class SceneResolution {
  rate = 60;
  private frames = 0;
  private cost = 0;
  private fast = 0;
  private last = -Infinity;
  private delivered = 0;
  private spare = 0;
  private reference = 0;
  private restored = 0;
  private fallback = 0;
  private retryAt = 0;

  reset() {
    this.frames = this.cost = this.fast = 0;
    this.last = -Infinity;
    this.delivered = this.spare = this.reference = this.restored = this.fallback = this.retryAt = 0;
  }

  sample(sec: number, now: number, scale: number, work = Infinity) {
    if (sec <= 0 || !Number.isFinite(sec)) return scale;
    const frames = sec * this.rate;
    // The tab moved to a faster screen, or power saving ended. Never
    // lower the target under load. Return to the normal 60 fps goal.
    if (this.rate < 60 && frames < .93 && ++this.fast >= 5) {
      this.rate = 60;
      this.reset();
      return scale;
    }
    // Bound the effect of a single upload or tab switch. Consistently
    // missing whole presentation intervals will still lower resolution.
    this.cost += Math.min(2, frames);
    this.delivered += Math.min(4, frames);
    if (work < Math.min(.017, 1 / this.rate)) this.spare++;
    if (++this.frames < 45) return scale;
    const average = this.cost / this.frames;
    const delivered = this.delivered / this.frames, spare = this.spare >= 36;
    this.frames = this.cost = this.fast = this.delivered = this.spare = 0;
    if (now - this.last < 1500) return scale;
    // In a capped compositor, throwing away pixels can buy no frames.
    // Try full detail again only after measuring the same delivery time
    // across a substantial cut in shaded pixels and short game callbacks.
    // A slower trial backs out, then gives normal scaling a full minute.
    if (this.restored) {
      if (average <= 1.2 || delivered < this.restored * .8) {
        this.restored = 0;
      } else if (spare && delivered <= this.restored * 1.1) {
        this.fallback = 0;
        return scale;
      } else {
        this.restored = 0;
        this.retryAt = now + 60000;
        // An unsuccessful trial goes straight back to the measured size.
        if (this.fallback) { this.last = now; return this.fallback; }
      }
    }
    if (now >= this.retryAt && spare && delivered > 1.25 && delivered / this.rate <= .051) {
      if (scale >= .8) this.reference = delivered;
      if (scale <= .66 && this.reference && Math.abs(delivered / this.reference - 1) < .08) {
        this.fallback = scale;
        this.restored = Math.min(delivered, this.reference);
        this.reference = 0;
        this.last = now;
        return 1;
      }
    } else this.reference = 0;
    const next = average > 1.2 ? Math.max(.55, scale * .9)
      : average < 1.05 ? Math.min(1, scale * 1.06) : scale;
    if (next === scale) return scale;
    this.last = now;
    return next;
  }
}
